"use client";

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailedResponse {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

export interface CreateOrderResponse {
  order_id: string;
  amount: number;
  currency: string;
}

export interface RazorpayCheckoutParams {
  amountInPaise: number;
  currency?: string;
  receipt?: string;
  description?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  onSuccess?: (verifyResult: any, paymentResponse: RazorpaySuccessResponse) => void | Promise<void>;
  onError?: (message: string) => void;
  onDismiss?: () => void;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", handler: (response: RazorpayFailedResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => RazorpayInstance;
  }
}

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

/** Dynamically ensures Razorpay's checkout.js script is loaded in the browser. */
export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  const existing = document.querySelector<HTMLScriptElement>(
    `script[src="${RAZORPAY_SCRIPT_URL}"]`
  );
  if (existing) {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      existing.addEventListener("load", () => resolve(!!window.Razorpay), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
    });
  }

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(!!window.Razorpay);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("admin-token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Creates a Razorpay order via the backend, opens the Standard Checkout modal,
 * and verifies the returned signature with the backend.
 */
export async function startRazorpayCheckout({
  amountInPaise,
  currency = "INR",
  receipt,
  description = "Course Enrollment Payment",
  prefill,
  notes,
  onSuccess,
  onError,
  onDismiss,
}: RazorpayCheckoutParams): Promise<void> {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!keyId) {
    onError?.("Razorpay key is not configured. Please contact support.");
    return;
  }

  const roundedAmount = Math.round(amountInPaise);
  if (!Number.isFinite(roundedAmount) || roundedAmount < 100) {
    onError?.("Payment amount must be at least ₹1.00 (100 paise).");
    return;
  }

  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    onError?.("Failed to load Razorpay Checkout. Please check your internet connection.");
    return;
  }

  const baseURL = process.env.NEXT_PUBLIC_BASE_URL || "";
  const headers = getAuthHeaders();

  let order: CreateOrderResponse;
  try {
    const orderRes = await fetch(`${baseURL}/api/create-order`, {
      method: "POST",
      credentials: "include",
      headers,
      body: JSON.stringify({
        amount: roundedAmount,
        currency,
        receipt: receipt || `rcpt_${Date.now()}`,
      }),
    });

    const orderData = await orderRes.json().catch(() => ({}));
    if (orderRes.status === 401) {
      onError?.(orderData?.message || "Please log in to continue with payment.");
      return;
    }
    if (!orderRes.ok || !orderData?.order_id) {
      onError?.(orderData?.message || orderData?.error || "Unable to create payment order.");
      return;
    }
    order = orderData;
  } catch (err: any) {
    onError?.(err?.message || "Network error while creating payment order.");
    return;
  }

  const rzp = new window.Razorpay({
    key: keyId,
    amount: order.amount,
    currency: order.currency || currency,
    name: "Masterstroke Academy",
    description,
    order_id: order.order_id,
    prefill,
    notes,
    theme: { color: "#e31e24" },
    modal: {
      ondismiss: () => {
        onDismiss?.();
      },
    },
    handler: async (paymentResponse: RazorpaySuccessResponse) => {
      try {
        const verifyRes = await fetch(`${baseURL}/api/verify-payment`, {
          method: "POST",
          credentials: "include",
          headers,
          body: JSON.stringify({
            razorpay_payment_id: paymentResponse.razorpay_payment_id,
            razorpay_order_id: paymentResponse.razorpay_order_id,
            razorpay_signature: paymentResponse.razorpay_signature,
          }),
        });

        const verifyData = await verifyRes.json().catch(() => ({}));
        if (!verifyRes.ok) {
          onError?.(verifyData?.message || verifyData?.error || "Payment verification failed.");
          return;
        }

        await onSuccess?.(verifyData, paymentResponse);
      } catch (err: any) {
        onError?.(err?.message || "Network error while verifying payment.");
      }
    },
  });

  rzp.on("payment.failed", (response: RazorpayFailedResponse) => {
    const desc = response?.error?.description || "Payment failed. Please try again.";
    onError?.(desc);
  });

  rzp.open();
}

"use client";

import { useState } from "react";
import { CreditCard, Loader2 } from "lucide-react";
import { startRazorpayCheckout, type RazorpaySuccessResponse } from "@/lib/razorpay";

interface RazorpayPayButtonProps {
  amountInPaise: number;
  currency?: string;
  receipt?: string;
  description?: string;
  label?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  disabled?: boolean;
  className?: string;
  onSuccess?: (verifyResult: any, paymentResponse: RazorpaySuccessResponse) => void | Promise<void>;
  onError?: (message: string) => void;
}

export function RazorpayPayButton({
  amountInPaise,
  currency = "INR",
  receipt,
  description,
  label = "Pay Online with Razorpay",
  prefill,
  notes,
  disabled = false,
  className = "",
  onSuccess,
  onError,
}: RazorpayPayButtonProps) {
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePay = async () => {
    if (processing || disabled) return;
    setErrorMsg(null);
    setProcessing(true);

    await startRazorpayCheckout({
      amountInPaise,
      currency,
      receipt,
      description,
      prefill,
      notes,
      onSuccess: async (verifyResult, paymentResponse) => {
        setProcessing(false);
        await onSuccess?.(verifyResult, paymentResponse);
      },
      onError: (msg) => {
        setProcessing(false);
        setErrorMsg(msg);
        onError?.(msg);
      },
      onDismiss: () => {
        setProcessing(false);
        const msg = "Payment cancelled by user.";
        setErrorMsg(msg);
        onError?.(msg);
      },
    });
  };

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={handlePay}
        disabled={disabled || processing}
        className={
          className ||
          "w-full flex items-center justify-center gap-2 rounded-xl bg-mst-red px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition-all hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
        }
      >
        {processing ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Processing Payment...
          </>
        ) : (
          <>
            <CreditCard className="h-3.5 w-3.5" />
            {label}
          </>
        )}
      </button>
      {errorMsg && (
        <p className="text-[11px] font-medium text-red-500 text-center">{errorMsg}</p>
      )}
    </div>
  );
}

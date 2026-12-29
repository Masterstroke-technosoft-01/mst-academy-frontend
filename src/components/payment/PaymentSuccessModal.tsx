"use client";

import { useState } from "react";
import { CheckCircle2, Download, Loader2, X } from "lucide-react";

export interface PaymentSuccessData {
  success?: boolean;
  verified?: boolean;
  message?: string;
  purchase?: {
    accountHolderName?: string;
    category?: string;
    amountPaid?: number;
    paymentDate?: string;
    transactionId?: string;
    paymentMethod?: string;
    status?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    invoiceNumber?: string;
    invoiceUrl?: string;
  };
}

interface PaymentSuccessModalProps {
  data: PaymentSuccessData | null;
  onClose: () => void;
}

export function PaymentSuccessModal({ data, onClose }: PaymentSuccessModalProps) {
  const [downloading, setDownloading] = useState(false);

  if (!data || !data.success || !data.verified) return null;

  const purchase = data.purchase;

  const handleDownloadInvoice = async () => {
    if (!purchase?.invoiceUrl || downloading) return;
    setDownloading(true);
    try {
      const res = await fetch(purchase.invoiceUrl);
      if (!res.ok) throw new Error("Failed to fetch invoice");
      const rawBlob = await res.blob();
      const pdfBlob = new Blob([rawBlob], { type: "application/pdf" });
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `${purchase.invoiceNumber || "invoice"}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(purchase.invoiceUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--border)]/50 transition"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500 mb-4">
          <CheckCircle2 size={36} />
        </div>

        <h3 className="text-xl font-black text-[var(--text)]">Payment Successful!</h3>
        <p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed">
          {data.message || "Payment verified and purchase approved"}
        </p>

        {purchase && (
          <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]/60 p-4 text-left text-xs space-y-2">
            {purchase.invoiceNumber && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)] font-medium">Invoice No.</span>
                <span className="font-bold text-[var(--text)] font-mono">{purchase.invoiceNumber}</span>
              </div>
            )}
            {typeof purchase.amountPaid === "number" && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)] font-medium">Amount Paid</span>
                <span className="font-extrabold text-emerald-600">
                  ₹{purchase.amountPaid.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            )}
            {(purchase.transactionId || purchase.razorpayPaymentId) && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)] font-medium">Transaction ID</span>
                <span className="font-bold text-[var(--text)] font-mono truncate max-w-[200px]">
                  {purchase.transactionId || purchase.razorpayPaymentId}
                </span>
              </div>
            )}
            {purchase.paymentMethod && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)] font-medium">Method</span>
                <span className="font-bold text-[var(--text)]">{purchase.paymentMethod}</span>
              </div>
            )}
            {purchase.status && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)] font-medium">Status</span>
                <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                  {purchase.status}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          {purchase?.invoiceUrl && (
            <button
              type="button"
              onClick={handleDownloadInvoice}
              disabled={downloading}
              className="w-full flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] py-3 text-sm font-bold text-[var(--text)] hover:border-mst-red transition disabled:opacity-60 cursor-pointer"
            >
              {downloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Downloading PDF...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Download Invoice
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-mst-red py-3.5 text-sm font-bold text-white shadow-lg shadow-mst-red/20 hover:brightness-110 transition-all"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}

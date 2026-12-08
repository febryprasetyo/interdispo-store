"use client"

import Link from "next/link"
import { useStoreSettings } from "@/context/StoreSettingsContext"

export interface UnboxingPolicySectionProps {
  acceptedTerms: boolean
  error?: string
  onToggleAcceptedTerms: (checked: boolean) => void
}

/**
 * Step 4 checkout section: mandatory unboxing video SOP agreement checkbox.
 */
export function UnboxingPolicySection({
  acceptedTerms,
  error,
  onToggleAcceptedTerms,
}: UnboxingPolicySectionProps) {
  const { businessRules, policies } = useStoreSettings()
  const descriptionText = policies.checkoutTermsDescription.replace(
    /\{\{\s*(hours|returnClaimWindowHours)\s*\}\}/gi,
    String(businessRules.returnClaimWindowHours)
  )

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <label
        className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
          error
            ? "border-[#DD0E1A] bg-red-50/40"
            : acceptedTerms
              ? "border-[#014EA2] bg-[#EEF5FC]"
              : "border-slate-200 bg-[#F8FAFC]"
        }`}
      >
        <input
          type="checkbox"
          checked={acceptedTerms}
          onChange={(e) => onToggleAcceptedTerms(e.target.checked)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "checkout-terms-err" : undefined}
          className="mt-1 h-5 w-5 shrink-0 rounded border-slate-300 accent-[#014EA2]"
        />
        <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          <span className="font-bold text-[#01244D]">
            {policies.checkoutTermsLabel}
          </span>{" "}
          {descriptionText}{" "}
          <span className="font-medium text-slate-600">
            (Batas klaim retur maksimal{" "}
            <span className="font-mono tabular-nums font-semibold text-[#01244D]">
              {businessRules.returnClaimWindowHours} jam
            </span>{" "}
            setelah paket diterima.){" "}
            <span className="inline-flex flex-wrap gap-x-2">
              <Link
                href="/info/syarat-ketentuan"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-[#014EA2] hover:underline"
              >
                Syarat &amp; Ketentuan
              </Link>
              <span aria-hidden="true">·</span>
              <Link
                href="/info/kebijakan-pengiriman"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-[#014EA2] hover:underline"
              >
                Kebijakan Pengiriman &amp; Pengembalian
              </Link>
              <span aria-hidden="true">·</span>
              <Link
                href="/info/kebijakan-privasi"
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-[#014EA2] hover:underline"
              >
                Kebijakan Privasi
              </Link>
            </span>
          </span>
        </div>
      </label>
      {error && (
        <p
          id="checkout-terms-err"
          className="mt-2 text-xs font-medium text-[#DD0E1A]"
        >
          {error}
        </p>
      )}
    </section>
  )
}

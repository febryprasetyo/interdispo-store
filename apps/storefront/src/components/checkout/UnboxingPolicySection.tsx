"use client"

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
            Saya menyetujui Syarat &amp; Ketentuan serta Kebijakan Video Unboxing Paket.
          </span>{" "}
          Demi standar mutu perlengkapan medis steril, komplain kekurangan atau kerusakan wajib menyertakan video unboxing utuh tanpa jeda sejak paket tersegel.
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

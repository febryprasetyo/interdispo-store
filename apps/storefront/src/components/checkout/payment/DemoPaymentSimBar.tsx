"use client"

import { CheckCircle2, Sparkles } from "lucide-react"

export interface DemoPaymentSimBarProps {
  onSimulatePaid: () => void
}

/**
 * Demo settlement trigger bar for sandbox/staging payment verification.
 */
export function DemoPaymentSimBar({ onSimulatePaid }: DemoPaymentSimBarProps) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Sparkles className="h-3.5 w-3.5 text-[#048987]" />
            Simulasi Pembayaran Demo
          </p>
          <p className="text-xs text-slate-600">
            Uji transisi verifikasi pembayaran{" "}
            <span className="font-mono font-semibold">settlement</span> secara instan tanpa transfer dana sungguhan.
          </p>
        </div>
        <button
          type="button"
          onClick={onSimulatePaid}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#166534] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
        >
          <CheckCircle2 className="h-4 w-4" />
          Simulasi Bayar Lunas
        </button>
      </div>
    </div>
  )
}

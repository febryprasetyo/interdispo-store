"use client"

import { Loader2, ShieldCheck } from "lucide-react"
import { formatRupiah } from "@/lib/data/format"

export interface MobileStickyCheckoutBarProps {
  grandTotal: number
  totalSavings: number
  isSubmitting: boolean
}

/**
 * Sticky bottom payment bar on mobile/tablet checkout, mirroring Tokopedia's sticky CTA bar.
 */
export function MobileStickyCheckoutBar({
  grandTotal,
  totalSavings,
  isSubmitting,
}: MobileStickyCheckoutBarProps) {
  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-4 py-2.5 shadow-[0_-4px_16px_rgba(15,23,42,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-500 leading-tight">
            Total Tagihan
          </p>
          <p className="font-mono text-base font-extrabold tabular-nums text-[#01244D] leading-tight">
            {formatRupiah(grandTotal)}
          </p>
          {totalSavings > 0 ? (
            <p className="text-[10px] font-bold text-[#048987] leading-tight mt-0.5">
              Hemat {formatRupiah(totalSavings)}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-[44px] px-5 py-2.5 items-center justify-center gap-2 rounded-xl bg-[#014EA2] hover:bg-[#01244D] disabled:bg-slate-400 text-white text-sm font-bold transition-colors shrink-0 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Memproses...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Bayar Sekarang</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}

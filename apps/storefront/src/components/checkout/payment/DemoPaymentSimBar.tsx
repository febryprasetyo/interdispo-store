"use client"

import type { ProviderMode } from "@interdispo/shared-types"
import { Ban, CheckCircle2, Clock, Sparkles } from "lucide-react"
import { useStoreSettings } from "@/context/StoreSettingsContext"

export type PaymentSimAction = "settlement" | "expire" | "cancel"

export interface DemoPaymentSimBarProps {
  paymentMode?: ProviderMode
  onSimulateAction?: (action: PaymentSimAction) => void | Promise<void>
  onSimulatePaid?: () => void
  isSimulating?: boolean
  simulatingAction?: PaymentSimAction | null
}

/**
 * Demo payment simulator bar for sandbox/mock verification.
 * Completely hidden when `paymentMode !== "mock"`.
 */
export function DemoPaymentSimBar({
  paymentMode = "live",
  onSimulateAction,
  onSimulatePaid,
  isSimulating = false,
  simulatingAction = null,
}: DemoPaymentSimBarProps) {
  const { environment } = useStoreSettings()
  // Simulator tidak pernah tampil di production, walau Midtrans masih mode mock.
  if (paymentMode !== "mock" || environment === "production") {
    return null
  }

  const trigger = (action: PaymentSimAction) => {
    if (onSimulateAction) {
      void onSimulateAction(action)
      return
    }
    if (action === "settlement" && onSimulatePaid) {
      onSimulatePaid()
    }
  }

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-4">
      <div className="flex flex-col gap-3">
        <div className="space-y-0.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Sparkles className="h-3.5 w-3.5 text-[#048987]" />
            Simulasi Pembayaran Demo (Mode Mock)
          </p>
          <p className="text-xs text-slate-600">
            Uji perubahan status pembayaran secara instan tanpa transfer dana sungguhan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSimulating}
            onClick={() => trigger("settlement")}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#166534] transition-colors disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {simulatingAction === "settlement" ? "Memproses..." : "Simulasi Bayar Lunas"}
          </button>

          <button
            type="button"
            disabled={isSimulating}
            onClick={() => trigger("expire")}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors disabled:opacity-60"
          >
            <Clock className="h-4 w-4" />
            {simulatingAction === "expire" ? "Memproses..." : "Simulasi Kedaluwarsa"}
          </button>

          <button
            type="button"
            disabled={isSimulating}
            onClick={() => trigger("cancel")}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-bold text-[#DD0E1A] hover:bg-red-100 transition-colors disabled:opacity-60"
          >
            <Ban className="h-4 w-4" />
            {simulatingAction === "cancel" ? "Memproses..." : "Simulasi Batalkan"}
          </button>
        </div>
      </div>
    </div>
  )
}

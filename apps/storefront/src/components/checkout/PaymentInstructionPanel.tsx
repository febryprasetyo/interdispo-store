"use client"

import { useMemo } from "react"
import type {
  PaymentChannelConfig,
  ProviderMode,
} from "@interdispo/shared-types"
import { RefreshCw, Repeat2, ShieldCheck } from "lucide-react"
import type { PaymentChannel, PaymentInstruction } from "@/lib/api/types"
import { StatusBadge } from "@/components/ui"
import { getPaymentChannelLabel } from "./PaymentMethodList"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import {
  buildVaDetailsFromInstruction,
  ChannelInstructionBody,
} from "./payment/ChannelInstructionBody"
import {
  DemoPaymentSimBar,
  type PaymentSimAction,
} from "./payment/DemoPaymentSimBar"

export interface PaymentInstructionPanelProps {
  channel: PaymentChannel
  displayId: string
  midtransOrderId: string
  grossAmount: number
  remainingFormatted: string
  instruction?: PaymentInstruction | null
  channels?: PaymentChannelConfig[]
  paymentMode?: ProviderMode
  onChangeMethod: () => void
  onSimulateAction?: (action: PaymentSimAction) => void | Promise<void>
  onSimulatePaid?: () => void
  isSimulating?: boolean
  simulatingAction?: PaymentSimAction | null
  onCheckStatus: () => void
  isCheckingStatus?: boolean
  statusMessage?: string | null
}

/**
 * Active payment instruction panel (VA, QRIS, e-wallet) with status checks and method switching.
 */
export function PaymentInstructionPanel({
  channel,
  displayId,
  midtransOrderId,
  grossAmount,
  remainingFormatted,
  instruction = null,
  channels,
  paymentMode = "live",
  onChangeMethod,
  onSimulateAction,
  onSimulatePaid,
  isSimulating = false,
  simulatingAction = null,
  onCheckStatus,
  isCheckingStatus = false,
  statusMessage = null,
}: PaymentInstructionPanelProps) {
  const isVa = channel.startsWith("va_")
  const { branding } = useStoreSettings()

  // Nomor VA hanya dari respons Midtrans; null berarti kode belum tersedia.
  const vaDetails = useMemo(
    () => (isVa ? buildVaDetailsFromInstruction(channel, instruction) : null),
    [channel, instruction, isVa]
  )

  const channelLabel = getPaymentChannelLabel(channel, channels)
  const channelShortBadge =
    vaDetails?.bankShort ??
    (channel === "qris"
      ? "QRIS"
      : channel === "gopay"
        ? "GOPAY"
        : "SHOPEEPAY")

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#014EA2] px-2.5 py-1 text-xs font-bold text-white">
                {channelShortBadge}
              </span>
              <h2 className="text-lg font-bold text-[#01244D]">{channelLabel}</h2>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Kode Referensi Pembayaran:{" "}
              <span className="font-mono font-semibold text-slate-800">
                {midtransOrderId}
              </span>
            </p>
          </div>
          <StatusBadge tone="warning" dot size="md">
            Menunggu Pembayaran
          </StatusBadge>
        </div>

        <div className="mt-5 space-y-5">
          <ChannelInstructionBody
            channel={channel}
            displayId={displayId}
            midtransOrderId={midtransOrderId}
            grossAmount={grossAmount}
            remainingFormatted={remainingFormatted}
            vaDetails={vaDetails}
            instruction={instruction}
            storeName={branding.storeName}
          />

          <div aria-live="polite" className="min-h-[20px]">
            {statusMessage && (
              <div className="rounded-lg border border-[#014EA2]/20 bg-[#EEF5FC] px-3.5 py-2.5 text-xs font-medium text-[#01244D]">
                {statusMessage}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onCheckStatus}
              disabled={isCheckingStatus}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#014EA2] bg-white px-4 py-2.5 text-sm font-bold text-[#014EA2] hover:bg-[#EEF5FC] transition-colors disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${isCheckingStatus ? "animate-spin" : ""}`}
              />
              {isCheckingStatus
                ? "Memeriksa Status..."
                : "Cek Status Pembayaran"}
            </button>

            <button
              type="button"
              onClick={onChangeMethod}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Repeat2 className="h-4 w-4" />
              Ganti Metode Pembayaran
            </button>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#048987]" />
            Status dicek otomatis setiap 5 detik. Mengganti metode membatalkan attempt lama secara aman (0% double payment).
          </p>
        </div>
      </div>

      {paymentMode === "mock" && (
        <DemoPaymentSimBar
          paymentMode={paymentMode}
          onSimulateAction={onSimulateAction}
          onSimulatePaid={onSimulatePaid}
          isSimulating={isSimulating}
          simulatingAction={simulatingAction}
        />
      )}
    </div>
  )
}

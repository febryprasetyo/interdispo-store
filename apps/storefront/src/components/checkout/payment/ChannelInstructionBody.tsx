"use client"

import { useState } from "react"
import { Check, Clock, Copy, Download, ExternalLink } from "lucide-react"
import type { PaymentChannel, PaymentInstruction } from "@/lib/api/types"
import { formatRupiah } from "@/lib/data/format"
import { BankingGuideAccordion, getTransferGuides } from "./BankingGuideAccordion"

export interface VaDetails {
  rawNumber: string
  formattedNumber: string
  billerCode?: string
  bankShort: string
  badgeClass: string
}

const VA_BADGE_MAP: Record<string, { bankShort: string; badgeClass: string }> = {
  va_bca: { bankShort: "BCA", badgeClass: "bg-[#014EA2] text-white" },
  va_mandiri: { bankShort: "MANDIRI BILL", badgeClass: "bg-[#01244D] text-white" },
  va_bni: { bankShort: "BNI", badgeClass: "bg-[#048987] text-white" },
  va_bri: { bankShort: "BRIVA", badgeClass: "bg-[#014EA2] text-white" },
  va_permata: { bankShort: "PERMATA", badgeClass: "bg-[#15803D] text-white" },
  va_cimb: { bankShort: "CIMB NIAGA", badgeClass: "bg-[#B91C1C] text-white" },
  va_bsi: { bankShort: "BSI", badgeClass: "bg-[#048987] text-white" },
  va_danamon: { bankShort: "DANAMON", badgeClass: "bg-[#D97706] text-white" },
  va_seabank: { bankShort: "SEABANK", badgeClass: "bg-[#EA580C] text-white" },
  va_saqu: { bankShort: "BANK SAQU", badgeClass: "bg-[#0F172A] text-white" },
  va_other: { bankShort: "BANK LAINNYA", badgeClass: "bg-[#15803D] text-white" },
}

export function buildVaDetailsFromInstruction(
  channel: PaymentChannel,
  instruction?: PaymentInstruction | null
): VaDetails | null {
  if (!instruction) return null
  const meta = VA_BADGE_MAP[channel]
  if (!meta) return null

  const rawNumber =
    channel === "va_mandiri"
      ? instruction.bill_key ?? instruction.va_number
      : instruction.va_number
  if (!rawNumber) return null
  // Mandiri Bill wajib memakai kode perusahaan (biller code) dari Midtrans — tidak ada nilai bawaan.
  if (channel === "va_mandiri" && !instruction.biller_code) return null

  return {
    rawNumber,
    formattedNumber: formatGroupedDigits(rawNumber),
    billerCode: channel === "va_mandiri" ? instruction.biller_code : undefined,
    bankShort: meta.bankShort,
    badgeClass: meta.badgeClass,
  }
}

function formatGroupedDigits(raw: string): string {
  return raw.replace(/(.{4})/g, "$1 ").trim()
}

/** Ditampilkan selama Midtrans belum mengirim kode pembayaran (tidak pernah memakai kode buatan). */
function PendingCodeNotice({ what }: { what: string }) {
  return (
    <div
      role="status"
      className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-center space-y-2"
    >
      <p className="flex items-center justify-center gap-2 text-sm font-bold text-amber-800">
        <Clock className="h-4 w-4" aria-hidden="true" />
        {what} belum tersedia dari Midtrans
      </p>
      <p className="text-xs text-amber-900/80">
        Tekan &quot;Cek Status Pembayaran&quot; beberapa saat lagi, atau ganti metode pembayaran.
      </p>
    </div>
  )
}

export interface ChannelInstructionBodyProps {
  channel: PaymentChannel
  displayId: string
  midtransOrderId: string
  grossAmount: number
  remainingFormatted: string
  vaDetails: VaDetails | null
  instruction?: PaymentInstruction | null
  /** Nama toko dari CMS (Brand), ditampilkan sebagai nama penerima/merchant. */
  storeName: string
}

/**
 * Channel-specific payment instruction body for Virtual Account, QRIS, and e-wallets.
 */
export function ChannelInstructionBody({
  channel,
  displayId,
  midtransOrderId,
  grossAmount,
  remainingFormatted,
  vaDetails,
  instruction,
  storeName,
}: ChannelInstructionBodyProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const isVa = channel.startsWith("va_")
  const qrCodeUrl = instruction?.qr_code_url
  const deeplinkUrl = instruction?.deeplink_url
  const isQris = channel === "qris"
  const isWallet = channel === "gopay" || channel === "shopeepay"

  const handleCopy = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
    setCopiedField(field)
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev))
    }, 2200)
  }

  const guides =
    isVa && vaDetails
      ? getTransferGuides(channel, vaDetails.formattedNumber, storeName, vaDetails.billerCode)
      : []

  if (isVa && !vaDetails) return <PendingCodeNotice what="Nomor Virtual Account" />

  if (isVa && vaDetails) {
    return (
      <>
        <div className="rounded-xl border border-[#014EA2]/20 bg-[#EEF5FC] p-4 sm:p-5 space-y-4">
          {vaDetails.billerCode && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#014EA2]/15 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Kode Perusahaan (Biller Code)
                </p>
                <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#01244D]">
                  {vaDetails.billerCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy("biller", vaDetails.billerCode!)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#014EA2] bg-white px-3.5 py-2 text-xs font-bold text-[#014EA2] hover:bg-[#014EA2] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2]"
              >
                {copiedField === "biller" ? (
                  <>
                    <Check className="h-4 w-4" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Salin Kode
                  </>
                )}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                {vaDetails.billerCode
                  ? "Kode Bayar / Bill Key"
                  : "Nomor Virtual Account"}
              </p>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-extrabold tracking-wider tabular-nums text-[#01244D]">
                {vaDetails.formattedNumber}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleCopy("va", vaDetails.rawNumber)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#014EA2] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#01244D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2] focus-visible:ring-offset-2"
            >
              {copiedField === "va" ? (
                <>
                  <Check className="h-4 w-4" />
                  Nomor VA Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Salin Nomor VA
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#014EA2]/15 pt-3">
            <div>
              <p className="text-xs font-semibold text-slate-600">
                Total Tagihan (Harus Sesuai)
              </p>
              <p className="font-mono text-lg font-bold tabular-nums text-[#014EA2]">
                {formatRupiah(grossAmount)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy("amount", String(grossAmount))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {copiedField === "amount" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#15803D]" />
                  Nominal Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin Nominal
                </>
              )}
            </button>
          </div>
        </div>

        <BankingGuideAccordion guides={guides} />
      </>
    )
  }

  if (isQris && !qrCodeUrl) return <PendingCodeNotice what="Kode QRIS" />

  if (isQris && qrCodeUrl) {
    return (
      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 text-center space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF5FC] px-3.5 py-1 text-xs font-bold text-[#014EA2]">
          QRIS Standar Nasional • Sisa Waktu:{" "}
          <span className="font-mono tabular-nums">{remainingFormatted}</span>
        </div>

        <div className="mx-auto w-fit rounded-xl border border-slate-200 bg-white p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#01244D]">
            {storeName}
          </p>
          {/* Gambar QR resmi dari Midtrans (actions.generate-qr-code). */}
          <img
            src={qrCodeUrl}
            alt={`Kode QRIS untuk pesanan ${displayId}`}
            width={220}
            height={220}
            className="mx-auto h-[220px] w-[220px] object-contain"
          />
          <p className="mt-2 font-mono text-sm font-bold tabular-nums text-[#014EA2]">
            {formatRupiah(grossAmount)}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <a
            href={qrCodeUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={`QRIS-${midtransOrderId}.png`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#014EA2] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#01244D] transition-colors"
          >
            <Download className="h-4 w-4" />
            Unduh QRIS
          </a>
          <button
            type="button"
            onClick={() => handleCopy("amount", String(grossAmount))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {copiedField === "amount" ? (
              <>
                <Check className="h-4 w-4 text-[#15803D]" />
                Nominal Tersalin
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Salin Nominal
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-600">
          Buka aplikasi e-wallet atau mobile banking Anda, pilih menu Scan QRIS, lalu arahkan kamera ke kode di atas.
        </p>
      </div>
    )
  }

  if (isWallet && !deeplinkUrl && !qrCodeUrl) {
    return <PendingCodeNotice what="Tautan pembayaran e-wallet" />
  }

  if (isWallet) {
    const walletName = channel === "gopay" ? "GoPay" : "ShopeePay"
    return (
      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
        {deeplinkUrl && (
          <div className="flex flex-col items-center text-center space-y-3">
            <p className="text-sm font-semibold text-[#01244D]">
              Lanjutkan pembayaran langsung di aplikasi {walletName}
            </p>
            <a
              href={deeplinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white transition-colors ${
                channel === "gopay"
                  ? "bg-[#048987] hover:bg-[#01244D]"
                  : "bg-[#DD0E1A] hover:bg-[#b90b15]"
              }`}
            >
              <ExternalLink className="h-4 w-4" />
              Buka Aplikasi {walletName}
            </a>
          </div>
        )}

        {qrCodeUrl && (
          <div className={`text-center space-y-3 ${deeplinkUrl ? "border-t border-slate-200 pt-4" : ""}`}>
            <p className="text-xs font-semibold text-slate-600">
              {deeplinkUrl ? "Atau scan kode QR dari HP Anda:" : `Scan kode QR dengan aplikasi ${walletName}:`}
            </p>
            <div className="mx-auto w-fit rounded-xl border border-slate-200 bg-white p-3">
              <img
                src={qrCodeUrl}
                alt={`Kode QR ${walletName} untuk pesanan ${displayId}`}
                width={200}
                height={200}
                className="h-[200px] w-[200px] object-contain"
              />
            </div>
          </div>
        )}
      </div>
    )
  }

  return null
}

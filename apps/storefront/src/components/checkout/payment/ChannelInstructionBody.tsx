"use client"

import { useState } from "react"
import { Check, Copy, Download, ExternalLink } from "lucide-react"
import type { PaymentChannel, PaymentInstruction } from "@/lib/api/types"
import { formatRupiah } from "@/lib/data/format"
import { InlineQrSvg } from "./InlineQrSvg"
import { BankingGuideAccordion, getTransferGuides } from "./BankingGuideAccordion"

export interface MockVaDetails {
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
): MockVaDetails | null {
  if (!instruction) return null
  const meta = VA_BADGE_MAP[channel]
  if (!meta) return null

  const rawNumber =
    channel === "va_mandiri"
      ? instruction.bill_key ?? instruction.va_number
      : instruction.va_number
  if (!rawNumber) return null

  return {
    rawNumber,
    formattedNumber: formatGroupedDigits(rawNumber),
    billerCode: channel === "va_mandiri" ? instruction.biller_code ?? "70012" : undefined,
    bankShort: meta.bankShort,
    badgeClass: meta.badgeClass,
  }
}

function hashDigits(seed: string, length: number): string {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  let out = ""
  let cur = Math.abs(hash)
  while (out.length < length) {
    cur = Math.abs(Math.imul(cur, 1103515245) + 12345)
    out += String(cur % 10)
  }
  return out.slice(0, length)
}

function formatGroupedDigits(raw: string): string {
  return raw.replace(/(.{4})/g, "$1 ").trim()
}

export function buildMockVaDetails(
  channel: PaymentChannel,
  seed: string
): MockVaDetails | null {
  const suffix = hashDigits(`${channel}-${seed}`, 11)
  switch (channel) {
    case "va_bca":
      return {
        rawNumber: `88010${suffix}`,
        formattedNumber: formatGroupedDigits(`88010${suffix}`),
        bankShort: "BCA",
        badgeClass: "bg-[#014EA2] text-white",
      }
    case "va_mandiri":
      return {
        rawNumber: `902${suffix.slice(0, 9)}`,
        formattedNumber: formatGroupedDigits(`902${suffix.slice(0, 9)}`),
        billerCode: "70012",
        bankShort: "MANDIRI BILL",
        badgeClass: "bg-[#01244D] text-white",
      }
    case "va_bni":
      return {
        rawNumber: `88100${suffix}`,
        formattedNumber: formatGroupedDigits(`88100${suffix}`),
        bankShort: "BNI",
        badgeClass: "bg-[#048987] text-white",
      }
    case "va_bri":
      return {
        rawNumber: `26215${suffix}`,
        formattedNumber: formatGroupedDigits(`26215${suffix}`),
        bankShort: "BRIVA",
        badgeClass: "bg-[#014EA2] text-white",
      }
    case "va_permata":
    case "va_cimb":
    case "va_bsi":
    case "va_danamon":
    case "va_seabank":
    case "va_saqu":
    case "va_other":
      return {
        rawNumber: `85280${suffix}`,
        formattedNumber: formatGroupedDigits(`85280${suffix}`),
        bankShort: VA_BADGE_MAP[channel]?.bankShort ?? "PERMATA",
        badgeClass: VA_BADGE_MAP[channel]?.badgeClass ?? "bg-[#15803D] text-white",
      }
    default:
      return null
  }
}

export interface ChannelInstructionBodyProps {
  channel: PaymentChannel
  displayId: string
  midtransOrderId: string
  grossAmount: number
  remainingFormatted: string
  vaDetails: MockVaDetails | null
  instruction?: PaymentInstruction | null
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
}: ChannelInstructionBodyProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [deeplinkNotice, setDeeplinkNotice] = useState<string | null>(null)

  const isVa = Boolean(vaDetails)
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

  const handleDownloadQr = () => {
    const svgEl = document.getElementById("interdispo-qr-svg")
    if (!svgEl) return
    const serializer = new XMLSerializer()
    const svgString = serializer.serializeToString(svgEl)
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `QRIS-${midtransOrderId}.svg`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const guides =
    isVa && vaDetails
      ? getTransferGuides(channel, vaDetails.formattedNumber, vaDetails.billerCode)
      : []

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

  if (isQris) {
    return (
      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 text-center space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF5FC] px-3.5 py-1 text-xs font-bold text-[#014EA2]">
          QRIS Standar Nasional • Sisa Waktu:{" "}
          <span className="font-mono tabular-nums">{remainingFormatted}</span>
        </div>

        <div className="mx-auto w-fit rounded-xl border border-slate-200 bg-white p-4">
          <p className="mb-2 text-xs font-bold tracking-wider text-[#01244D]">
            INTERDISPO STORE (PRODUK MEDIS RESMI)
          </p>
          <InlineQrSvg
            seed={instruction?.qr_string || midtransOrderId}
            label={`Kode QRIS untuk pesanan ${displayId}`}
          />
          <p className="mt-2 font-mono text-sm font-bold tabular-nums text-[#014EA2]">
            {formatRupiah(grossAmount)}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadQr}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#014EA2] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#01244D] transition-colors"
          >
            <Download className="h-4 w-4" />
            Unduh QRIS
          </button>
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

  if (isWallet) {
    return (
      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
        <div className="flex flex-col items-center text-center space-y-3">
          <p className="text-sm font-semibold text-[#01244D]">
            Lanjutkan pembayaran langsung di aplikasi{" "}
            {channel === "gopay" ? "GoPay / Gojek" : "ShopeePay"}
          </p>
          <button
            type="button"
            onClick={() => {
              const deeplink =
                instruction?.deeplink_url ??
                (channel === "gopay"
                  ? "gojek://gopay/merchanttransfer"
                  : "shopeeid://shopeepay")
              if (deeplink.startsWith("http://") || deeplink.startsWith("https://")) {
                window.open(deeplink, "_blank", "noopener,noreferrer")
              } else {
                setDeeplinkNotice(
                  `Aplikasi pembayaran (${deeplink}) siap dibuka di perangkat mobile.`
                )
              }
            }}
            className={`inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white transition-colors ${
              channel === "gopay"
                ? "bg-[#048987] hover:bg-[#01244D]"
                : "bg-[#DD0E1A] hover:bg-[#b90b15]"
            }`}
          >
            <ExternalLink className="h-4 w-4" />
            Buka Aplikasi {channel === "gopay" ? "GoPay" : "ShopeePay"}
          </button>

          {deeplinkNotice && (
            <p
              role="status"
              aria-live="polite"
              className="rounded-lg border border-[#014EA2]/20 bg-[#EEF5FC] px-3.5 py-2 text-xs text-[#01244D]"
            >
              {deeplinkNotice}
            </p>
          )}
        </div>

        <div className="border-t border-slate-200 pt-4 text-center space-y-3">
          <p className="text-xs font-semibold text-slate-600">
            Atau scan QR Fallback dari HP Anda (Desktop):
          </p>
          <div className="mx-auto w-fit rounded-xl border border-slate-200 bg-white p-3">
            <InlineQrSvg
              seed={`${channel}-${midtransOrderId}`}
              label={`QR Fallback ${channel} untuk ${displayId}`}
            />
          </div>
        </div>
      </div>
    )
  }

  return null
}

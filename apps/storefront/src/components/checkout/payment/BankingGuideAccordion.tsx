"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import type { PaymentChannel } from "@/lib/data/types"

export interface TransferGuide {
  title: string
  steps: string[]
}

export function getTransferGuides(
  channel: PaymentChannel,
  vaFormatted: string,
  storeName: string,
  billerCode?: string
): TransferGuide[] {
  if (channel === "va_mandiri" && billerCode) {
    return [
      {
        title: "Panduan Livin' by Mandiri",
        steps: [
          "Buka aplikasi Livin' by Mandiri dan masuk ke akun Anda.",
          `Pilih menu Bayar, lalu ketik kode perusahaan ${billerCode}.`,
          `Masukkan Kode Bayar / Bill Key: ${vaFormatted}.`,
          `Periksa nama penerima ${storeName} dan total tagihan, lalu konfirmasi dengan PIN.`,
        ],
      },
      {
        title: "Panduan ATM Mandiri",
        steps: [
          "Masukkan kartu ATM dan PIN Mandiri Anda.",
          "Pilih Bayar/Beli > Lainnya > Lainnya > Multi Payment.",
          `Masukkan Kode Perusahaan ${billerCode} lalu tekan Benar.`,
          `Masukkan Kode Bayar ${vaFormatted}, pastikan nominal sesuai, lalu konfirmasi.`,
        ],
      },
    ]
  }

  const bankInfo: Record<
    string,
    { bankName: string; mobileApp: string }
  > = {
    va_bca: { bankName: "BCA", mobileApp: "m-BCA / myBCA" },
    va_bni: { bankName: "BNI", mobileApp: "wondr / BNI Mobile" },
    va_bri: { bankName: "BRI", mobileApp: "BRImo" },
    va_permata: { bankName: "Permata", mobileApp: "PermataME" },
  }

  // Bank tanpa panduan khusus memakai langkah umum (bukan panduan bank lain).
  const { bankName, mobileApp } = bankInfo[channel] ?? { bankName: "bank Anda", mobileApp: "mobile banking" }

  return [
    {
      title: `Panduan ${mobileApp}`,
      steps: [
        `Buka aplikasi ${mobileApp} dan pilih menu Transfer > Virtual Account.`,
        `Masukkan Nomor Virtual Account: ${vaFormatted}.`,
        `Pastikan nama merchant ${storeName} dan nominal tagihan sudah sesuai.`,
        "Masukkan PIN transaksi Anda untuk menyelesaikan pembayaran.",
      ],
    },
    {
      title: `Panduan ATM ${bankName}`,
      steps: [
        `Masukkan kartu ATM dan PIN ${bankName} Anda.`,
        "Pilih Transaksi Lainnya > Transfer > Ke Rekening Virtual Account.",
        `Masukkan Nomor Virtual Account ${vaFormatted} lalu tekan Benar.`,
        "Periksa detail tagihan di layar, lalu pilih Ya untuk membayar.",
      ],
    },
  ]
}

export interface BankingGuideAccordionProps {
  guides: TransferGuide[]
}

/**
 * Expandable ATM & mobile banking transfer instructions accordion.
 */
export function BankingGuideAccordion({ guides }: BankingGuideAccordionProps) {
  const [openGuideIndex, setOpenGuideIndex] = useState<number | null>(0)

  if (guides.length === 0) return null

  return (
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
        Panduan Pembayaran
      </p>
      {guides.map((guide, idx) => {
        const isOpen = openGuideIndex === idx
        return (
          <div
            key={guide.title}
            className="rounded-xl border border-slate-200 bg-white overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenGuideIndex(isOpen ? null : idx)}
              className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#01244D] hover:bg-slate-50"
            >
              <span>{guide.title}</span>
              {isOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              )}
            </button>
            {isOpen && (
              <ol className="list-decimal space-y-1.5 border-t border-slate-100 bg-[#F8FAFC] px-8 py-3.5 text-sm text-slate-700">
                {guide.steps.map((step, sIdx) => (
                  <li key={sIdx}>{step}</li>
                ))}
              </ol>
            )}
          </div>
        )
      })}
    </div>
  )
}

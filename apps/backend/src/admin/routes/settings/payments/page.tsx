import {
  CheckCircleSolid as RawCheckCircleSolid,
  ClockSolid as RawClockSolid,
  CreditCard as RawCreditCard,
  ShieldCheck as RawShieldCheck,
  XMark as RawXMark,
} from "@medusajs/icons"
import type { ComponentType } from "react"
import { useMemo, useState } from "react"
import "../../../styles/interdispo-admin.css"

type IconComponent = ComponentType<{ className?: string }>

const CheckCircleSolid = RawCheckCircleSolid as unknown as IconComponent
const ClockSolid = RawClockSolid as unknown as IconComponent
const CreditCard = RawCreditCard as unknown as IconComponent
const ShieldCheck = RawShieldCheck as unknown as IconComponent
const XMark = RawXMark as unknown as IconComponent

interface PaymentChannel {
  id: string
  group: "qris" | "va" | "ewallet" | "card"
  name: string
  code: string
  feeLabel: string
  settlement: string
  description: string
  enabled: boolean
}

const INITIAL_CHANNELS: PaymentChannel[] = [
  {
    id: "ch_qris",
    group: "qris",
    name: "QRIS Nasional (Dynamic)",
    code: "qris",
    feeLabel: "MDR 0,7%",
    settlement: "T+1 Hari Kerja",
    description: "Pembayaran instan via mobile banking & dompet digital seluruh Indonesia.",
    enabled: true,
  },
  {
    id: "ch_bca_va",
    group: "va",
    name: "BCA Virtual Account",
    code: "bca_va",
    feeLabel: "Rp 4.000 / transaksi",
    settlement: "T+1 Hari Kerja",
    description: "Verifikasi otomatis untuk transfer B2B Rumah Sakit, Klinik, dan Apotek.",
    enabled: true,
  },
  {
    id: "ch_mandiri_va",
    group: "va",
    name: "Mandiri Bill Payment (VA)",
    code: "echannel",
    feeLabel: "Rp 4.000 / transaksi",
    settlement: "T+1 Hari Kerja",
    description: "Kanal pembayaran korporasi & pengadaan fasilitas kesehatan.",
    enabled: true,
  },
  {
    id: "ch_bni_va",
    group: "va",
    name: "BNI Virtual Account",
    code: "bni_va",
    feeLabel: "Rp 4.000 / transaksi",
    settlement: "T+1 Hari Kerja",
    description: "Transfer Virtual Account BNI dengan konfirmasi otomatis via webhook.",
    enabled: true,
  },
  {
    id: "ch_bri_va",
    group: "va",
    name: "BRI Virtual Account (BRIVA)",
    code: "bri_va",
    feeLabel: "Rp 4.000 / transaksi",
    settlement: "T+1 Hari Kerja",
    description: "Mendukung pembayaran dari seluruh jaringan BRI & BRImo.",
    enabled: true,
  },
  {
    id: "ch_gopay",
    group: "ewallet",
    name: "GoPay",
    code: "gopay",
    feeLabel: "MDR 2,0%",
    settlement: "T+1 Hari Kerja",
    description: "Checkout cepat menggunakan aplikasi Gojek / GoPay.",
    enabled: true,
  },
  {
    id: "ch_shopeepay",
    group: "ewallet",
    name: "ShopeePay",
    code: "shopeepay",
    feeLabel: "MDR 2,0%",
    settlement: "T+1 Hari Kerja",
    description: "Deep-link & QR checkout melalui aplikasi ShopeePay.",
    enabled: false,
  },
  {
    id: "ch_card",
    group: "card",
    name: "Kartu Kredit / Debit (Visa, Mastercard, JCB)",
    code: "credit_card",
    feeLabel: "2,9% + Rp 2.000",
    settlement: "T+2 Hari Kerja",
    description: "Dilengkapi proteksi 3D Secure (3DS) Midtrans untuk transaksi klinis.",
    enabled: false,
  },
]

const GROUP_LABELS: Record<PaymentChannel["group"], { title: string; subtitle: string }> = {
  qris: {
    title: "QRIS",
    subtitle: "Standar pembayaran kode QR nasional dengan verifikasi real-time.",
  },
  va: {
    title: "Virtual Account (Transfer Bank)",
    subtitle: "Metode utama pengadaan alat kesehatan untuk rumah sakit, klinik, dan apotek.",
  },
  ewallet: {
    title: "E-Wallet",
    subtitle: "Dompet digital populer untuk pembelian retail & repeat order cepat.",
  },
  card: {
    title: "Kartu Kredit & Debit",
    subtitle: "Pembayaran kartu berlogo Visa, Mastercard, dan JCB dengan 3DS.",
  },
}

export default function PaymentSettingsPage() {
  const [channels, setChannels] = useState<PaymentChannel[]>(INITIAL_CHANNELS)
  const [environment, setEnvironment] = useState<"sandbox" | "production">("sandbox")
  const [expiryHours, setExpiryHours] = useState("24")
  const [autoCancel, setAutoCancel] = useState(true)
  const [toast, setToast] = useState<string | null>(null)

  const activeCount = useMemo(() => channels.filter((c) => c.enabled).length, [channels])

  const toggleChannel = (id: string) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.id === id ? { ...ch, enabled: !ch.enabled } : ch))
    )
  }

  const handleSave = () => {
    setToast(
      `Konfigurasi Midtrans (${environment.toUpperCase()}) dengan ${activeCount} kanal aktif berhasil disimpan (pratinjau Fase 2).`
    )
  }

  return (
    <div className="w-full flex flex-col gap-y-5">
      {/* Header Banner */}
      <div
        className="w-full rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
        style={{
          background: "linear-gradient(135deg, #01244d 0%, #014ea2 62%, #048987 100%)",
          color: "#ffffff",
        }}
      >
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-200">
            <CreditCard className="w-4 h-4" />
            <span>Pengaturan Gateway • Midtrans Snap</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Metode Pembayaran
          </h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Atur kanal pembayaran Midtrans (QRIS, Virtual Account Bank, E-Wallet) serta batas waktu kedaluwarsa tagihan di Storefront Interdispo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.14)",
              border: "1px solid rgba(255, 255, 255, 0.24)",
              color: "#ffffff",
            }}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Midtrans {environment === "sandbox" ? "Sandbox" : "Production"}
          </span>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "#ffffff",
              color: "#01244d",
            }}
          >
            Simpan Pengaturan
          </button>
        </div>
      </div>

      {toast && (
        <div
          className="w-full rounded-lg px-4 py-2.5 text-sm font-medium flex items-center justify-between"
          style={{
            backgroundColor: "var(--id-tint)",
            border: "1px solid var(--id-primary)",
            color: "var(--id-text)",
          }}
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded cursor-pointer"
            style={{ color: "var(--id-text-muted)" }}
            aria-label="Tutup notifikasi"
          >
            <XMark className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "Kanal Aktif",
            value: `${activeCount} / ${channels.length}`,
            sub: "Tampil pada halaman checkout",
            icon: CheckCircleSolid,
            color: "#059669",
          },
          {
            label: "Batas Pembayaran",
            value: `${expiryHours} Jam`,
            sub: autoCancel ? "Batal otomatis jika kedaluwarsa" : "Batal manual oleh admin",
            icon: ClockSolid,
            color: "var(--id-primary)",
          },
          {
            label: "Webhook Endpoint",
            value: "/webhooks/midtrans",
            sub: "Verifikasi signature SHA-512 aktif",
            icon: ShieldCheck,
            color: "var(--id-teal)",
          },
          {
            label: "Mata Uang Utama",
            value: "IDR (Rp)",
            sub: "Rupiah Indonesia • Settlement T+1",
            icon: CreditCard,
            color: "var(--id-primary)",
          },
        ].map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="rounded-xl p-4 flex flex-col gap-1.5"
              style={{
                backgroundColor: "var(--id-surface)",
                border: "1px solid var(--id-border)",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--id-text-muted)" }}>
                  {card.label}
                </span>
                <span style={{ color: card.color }}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="text-lg font-bold truncate" style={{ color: "var(--id-heading)" }}>
                {card.value}
              </div>
              <div className="text-xs" style={{ color: "var(--id-text-muted)" }}>
                {card.sub}
              </div>
            </div>
          )
        })}
      </div>

      {/* Main Grid: Channels + Gateway Policy */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 flex flex-col gap-4">
          {(["qris", "va", "ewallet", "card"] as const).map((groupKey) => {
            const groupChannels = channels.filter((c) => c.group === groupKey)
            const meta = GROUP_LABELS[groupKey]
            return (
              <div
                key={groupKey}
                className="rounded-xl overflow-hidden"
                style={{
                  backgroundColor: "var(--id-surface)",
                  border: "1px solid var(--id-border)",
                }}
              >
                <div
                  className="px-5 py-3.5"
                  style={{
                    backgroundColor: "var(--id-surface-subtle)",
                    borderBottom: "1px solid var(--id-border)",
                  }}
                >
                  <h2 className="text-sm font-bold" style={{ color: "var(--id-heading)" }}>
                    {meta.title}
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: "var(--id-text-muted)" }}>
                    {meta.subtitle}
                  </p>
                </div>

                <div className="divide-y" style={{ borderColor: "var(--id-border)" }}>
                  {groupChannels.map((ch) => (
                    <div
                      key={ch.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      style={{ borderBottom: "1px solid var(--id-border)" }}
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold" style={{ color: "var(--id-heading)" }}>
                            {ch.name}
                          </span>
                          <span
                            className="font-mono text-[11px] px-2 py-0.5 rounded"
                            style={{
                              backgroundColor: "var(--id-surface-subtle)",
                              border: "1px solid var(--id-border)",
                              color: "var(--id-text-muted)",
                            }}
                          >
                            {ch.code}
                          </span>
                        </div>
                        <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
                          {ch.description}
                        </p>
                        <div className="text-[11px] font-medium flex flex-wrap gap-3 mt-0.5" style={{ color: "var(--id-teal)" }}>
                          <span>Biaya: {ch.feeLabel}</span>
                          <span>•</span>
                          <span>Settlement: {ch.settlement}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={ch.enabled}
                        onClick={() => toggleChannel(ch.id)}
                        className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors"
                        style={{
                          backgroundColor: ch.enabled ? "var(--id-teal)" : "var(--id-border)",
                        }}
                      >
                        <span
                          className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                          style={{
                            transform: ch.enabled ? "translateX(22px)" : "translateX(4px)",
                          }}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Gateway Policy Sidebar */}
        <div
          className="rounded-xl p-5 flex flex-col gap-4 self-start"
          style={{
            backgroundColor: "var(--id-surface)",
            border: "1px solid var(--id-border)",
          }}
        >
          <div>
            <h2 className="text-sm font-bold" style={{ color: "var(--id-heading)" }}>
              Kebijakan &amp; Mode Midtrans
            </h2>
            <p className="text-xs mt-1" style={{ color: "var(--id-text-muted)" }}>
              Kredensial Server Key &amp; Client Key dikelola aman melalui environment variables backend (`MIDTRANS_SERVER_KEY`).
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
              Environment Gateway
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["sandbox", "production"] as const).map((env) => {
                const active = environment === env
                return (
                  <button
                    key={env}
                    type="button"
                    onClick={() => setEnvironment(env)}
                    className="py-2 px-3 rounded-lg text-xs font-semibold uppercase cursor-pointer"
                    style={{
                      backgroundColor: active ? "var(--id-primary)" : "var(--id-surface-subtle)",
                      color: active ? "#ffffff" : "var(--id-text)",
                      border: `1px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
                    }}
                  >
                    {env}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
              Batas Waktu Kedaluwarsa Tagihan
            </label>
            <select
              value={expiryHours}
              onChange={(e) => setExpiryHours(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-xs font-medium"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                border: "1px solid var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              <option value="1">1 Jam (Transaksi Instan)</option>
              <option value="6">6 Jam</option>
              <option value="24">24 Jam (Direkomendasikan untuk VA B2B)</option>
              <option value="48">48 Jam</option>
            </select>
          </div>

          <label
            className="flex items-start gap-2.5 p-3 rounded-lg cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
            }}
          >
            <input
              type="checkbox"
              checked={autoCancel}
              onChange={(e) => setAutoCancel(e.target.checked)}
              className="mt-0.5"
            />
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                Batalkan Otomatis &amp; Lepas Reservasi Stok
              </span>
              <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                Jika pembayaran tidak diterima dalam {expiryHours} jam, stok produk otomatis dikembalikan ke Gudang Pusat Surabaya.
              </span>
            </div>
          </label>

          <button
            type="button"
            onClick={handleSave}
            className="w-full py-2.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--id-primary)",
              color: "#ffffff",
            }}
          >
            Simpan Konfigurasi Midtrans
          </button>
        </div>
      </div>
    </div>
  )
}

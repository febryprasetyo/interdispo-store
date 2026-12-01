import {
  BuildingStorefront as RawBuildingStorefront,
  CheckCircleSolid as RawCheckCircleSolid,
  GlobeEurope as RawGlobeEurope,
  ShieldCheck as RawShieldCheck,
  XMark as RawXMark,
} from "@medusajs/icons"
import type { ComponentType } from "react"
import { useState } from "react"
import "../../../styles/interdispo-admin.css"

type IconComponent = ComponentType<{ className?: string }>

const BuildingStorefront = RawBuildingStorefront as unknown as IconComponent
const CheckCircleSolid = RawCheckCircleSolid as unknown as IconComponent
const GlobeEurope = RawGlobeEurope as unknown as IconComponent
const ShieldCheck = RawShieldCheck as unknown as IconComponent
const XMark = RawXMark as unknown as IconComponent

type BannerTone = "navy" | "blue" | "teal"

const TONE_STYLES: Record<BannerTone, { label: string; bg: string }> = {
  navy: { label: "Deep Navy (#01244D)", bg: "#01244d" },
  blue: { label: "Primary Blue (#014EA2)", bg: "#014ea2" },
  teal: { label: "Clinical Teal (#048987)", bg: "#048987" },
}

export default function StorefrontSettingsPage() {
  const [bannerEnabled, setBannerEnabled] = useState(true)
  const [bannerTone, setBannerTone] = useState<BannerTone>("navy")
  const [bannerText, setBannerText] = useState(
    "Gratis Ongkir Instan Surabaya untuk pemesanan produk medis min. Rp 1.500.000 • Distributor Resmi Alkes Kemenkes RI"
  )
  const [bannerCta, setBannerCta] = useState("Lihat Katalog Produk")
  const [heroTitle, setHeroTitle] = useState(
    "Distributor Perlengkapan & Alat Kesehatan Terstandar Kemenkes RI"
  )
  const [heroSubtitle, setHeroSubtitle] = useState(
    "Pengiriman cepat langsung dari Gudang Pusat Surabaya untuk Rumah Sakit, Klinik, Laboratorium, dan Apotek di seluruh Indonesia."
  )
  const [operatingHours, setOperatingHours] = useState("Senin - Sabtu, 08:00 - 17:00 WIB")
  const [whatsappCs, setWhatsappCs] = useState("+62 811-3450-8899")
  const [supportEmail, setSupportEmail] = useState("cs@interdispo.id")
  const [unboxingNoticeEnabled, setUnboxingNoticeEnabled] = useState(true)
  const [unboxingNoticeText, setUnboxingNoticeText] = useState(
    "Demi menjaga standar sterilitas alat kesehatan, seluruh klaim retur/kekurangan barang wajib melampirkan video unboxing utuh tanpa jeda sejak paket tersegel."
  )
  const [savedToast, setSavedToast] = useState<string | null>(null)

  const handleSave = () => {
    setSavedToast("Pengaturan konten storefront & informasi klinis berhasil disimpan (pratinjau Fase 2).")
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
            <GlobeEurope className="w-4 h-4" />
            <span>CMS &amp; Identitas Klinis Storefront</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Konten Storefront
          </h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Kelola pita pengumuman (announcement banner), tajuk utama, informasi jam operasional Gudang Pusat Surabaya, dan pemberitahuan SOP klinis di halaman checkout.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer self-start lg:self-center"
          style={{
            backgroundColor: "#ffffff",
            color: "#01244d",
          }}
        >
          Simpan Perubahan Konten
        </button>
      </div>

      {savedToast && (
        <div
          className="w-full rounded-lg px-4 py-2.5 text-sm font-medium flex items-center justify-between"
          style={{
            backgroundColor: "var(--id-tint)",
            border: "1px solid var(--id-primary)",
            color: "var(--id-text)",
          }}
        >
          <span className="flex items-center gap-2">
            <CheckCircleSolid className="w-4 h-4" />
            {savedToast}
          </span>
          <button
            type="button"
            onClick={() => setSavedToast(null)}
            className="p-1 rounded cursor-pointer"
            style={{ color: "var(--id-text-muted)" }}
            aria-label="Tutup pesan"
          >
            <XMark className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Editor + Live Preview Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Form Editor */}
        <div className="xl:col-span-7 flex flex-col gap-5">
          {/* Announcement Banner Settings */}
          <div
            className="rounded-xl p-5 flex flex-col gap-4"
            style={{
              backgroundColor: "var(--id-surface)",
              border: "1px solid var(--id-border)",
            }}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold" style={{ color: "var(--id-heading)" }}>
                  Pita Pengumuman Atas (Announcement Banner)
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--id-text-muted)" }}>
                  Tampil di bagian paling atas seluruh halaman storefront Interdispo.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={bannerEnabled}
                onClick={() => setBannerEnabled((prev) => !prev)}
                className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors"
                style={{
                  backgroundColor: bannerEnabled ? "var(--id-teal)" : "var(--id-border)",
                }}
              >
                <span
                  className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                  style={{
                    transform: bannerEnabled ? "translateX(22px)" : "translateX(4px)",
                  }}
                />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                Teks Pengumuman
              </label>
              <input
                type="text"
                value={bannerText}
                onChange={(e) => setBannerText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  border: "1px solid var(--id-border)",
                  color: "var(--id-text)",
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                  Label Tombol CTA
                </label>
                <input
                  type="text"
                  value={bannerCta}
                  onChange={(e) => setBannerCta(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                  style={{
                    backgroundColor: "var(--id-surface-subtle)",
                    border: "1px solid var(--id-border)",
                    color: "var(--id-text)",
                  }}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                  Warna Pita Klinis
                </label>
                <select
                  value={bannerTone}
                  onChange={(e) => setBannerTone(e.target.value as BannerTone)}
                  className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                  style={{
                    backgroundColor: "var(--id-surface-subtle)",
                    border: "1px solid var(--id-border)",
                    color: "var(--id-text)",
                  }}
                >
                  {(Object.keys(TONE_STYLES) as BannerTone[]).map((tone) => (
                    <option key={tone} value={tone}>
                      {TONE_STYLES[tone].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Hero & Contact Info */}
          <div
            className="rounded-xl p-5 flex flex-col gap-4"
            style={{
              backgroundColor: "var(--id-surface)",
              border: "1px solid var(--id-border)",
            }}
          >
            <div>
              <h2 className="text-sm font-bold" style={{ color: "var(--id-heading)" }}>
                Tajuk Utama &amp; Informasi Operasional Klinis
              </h2>
              <p className="text-xs mt-0.5" style={{ color: "var(--id-text-muted)" }}>
                Ditampilkan pada beranda storefront dan footer layanan pelanggan.
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                Judul Utama Storefront (Hero Heading)
              </label>
              <input
                type="text"
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  border: "1px solid var(--id-border)",
                  color: "var(--id-text)",
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                Subjudul Deskripsi Klinis
              </label>
              <textarea
                rows={2}
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-xs outline-none resize-none"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  border: "1px solid var(--id-border)",
                  color: "var(--id-text)",
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                  Jam Operasional Gudang
                </label>
                <input
                  type="text"
                  value={operatingHours}
                  onChange={(e) => setOperatingHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                  style={{
                    backgroundColor: "var(--id-surface-subtle)",
                    border: "1px solid var(--id-border)",
                    color: "var(--id-text)",
                  }}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                  WhatsApp CS Farmasi
                </label>
                <input
                  type="text"
                  value={whatsappCs}
                  onChange={(e) => setWhatsappCs(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg font-mono text-xs outline-none"
                  style={{
                    backgroundColor: "var(--id-surface-subtle)",
                    border: "1px solid var(--id-border)",
                    color: "var(--id-text)",
                  }}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                  Email Layanan Resmi
                </label>
                <input
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-xs outline-none"
                  style={{
                    backgroundColor: "var(--id-surface-subtle)",
                    border: "1px solid var(--id-border)",
                    color: "var(--id-text)",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Clinical Checkout Notice */}
          <div
            className="rounded-xl p-5 flex flex-col gap-3"
            style={{
              backgroundColor: "var(--id-surface)",
              border: "1px solid var(--id-border)",
            }}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold" style={{ color: "var(--id-heading)" }}>
                  Pemberitahuan Wajib Video Unboxing (Checkout)
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--id-text-muted)" }}>
                  Tampilkan kotak peringatan SOP klaim produk sebelum pelanggan menyelesaikan pesanan.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={unboxingNoticeEnabled}
                onClick={() => setUnboxingNoticeEnabled((prev) => !prev)}
                className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors"
                style={{
                  backgroundColor: unboxingNoticeEnabled ? "var(--id-teal)" : "var(--id-border)",
                }}
              >
                <span
                  className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                  style={{
                    transform: unboxingNoticeEnabled ? "translateX(22px)" : "translateX(4px)",
                  }}
                />
              </button>
            </div>
            <textarea
              rows={2}
              value={unboxingNoticeText}
              onChange={(e) => setUnboxingNoticeText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-xs outline-none resize-none"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                border: "1px solid var(--id-border)",
                color: "var(--id-text)",
              }}
            />
          </div>
        </div>

        {/* Right: Live Storefront Preview */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div
            className="rounded-xl overflow-hidden sticky top-4"
            style={{
              backgroundColor: "var(--id-surface)",
              border: "1px solid var(--id-border)",
            }}
          >
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderBottom: "1px solid var(--id-border)",
              }}
            >
              <div className="flex items-center gap-2 text-xs font-bold" style={{ color: "var(--id-heading)" }}>
                <BuildingStorefront className="w-4 h-4" />
                <span>Pratinjau Langsung Storefront</span>
              </div>
              <span className="text-[11px] font-mono" style={{ color: "var(--id-text-muted)" }}>
                interdispo.id
              </span>
            </div>

            {/* Preview Announcement Bar */}
            {bannerEnabled && (
              <div
                className="px-4 py-2.5 text-xs flex flex-wrap items-center justify-center gap-2 text-center"
                style={{
                  backgroundColor: TONE_STYLES[bannerTone].bg,
                  color: "#ffffff",
                }}
              >
                <span>{bannerText || "Teks pengumuman storefront"}</span>
                {bannerCta.trim() && (
                  <span
                    className="px-2 py-0.5 rounded text-[11px] font-semibold"
                    style={{
                      backgroundColor: "rgba(255, 255, 255, 0.18)",
                      color: "#ffffff",
                    }}
                  >
                    {bannerCta}
                  </span>
                )}
              </div>
            )}

            {/* Preview Hero Section */}
            <div className="p-5 flex flex-col gap-4">
              <div
                className="rounded-xl p-5 flex flex-col gap-2"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  border: "1px solid var(--id-border)",
                }}
              >
                <span
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--id-teal)" }}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Terdaftar Kemenkes RI (AKD / AKL)
                </span>
                <h3 className="text-base font-bold leading-snug" style={{ color: "var(--id-heading)" }}>
                  {heroTitle || "Judul Storefront Interdispo"}
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: "var(--id-text-muted)" }}>
                  {heroSubtitle || "Deskripsi singkat layanan distribusi alat kesehatan."}
                </p>
              </div>

              {/* Preview Operational Info */}
              <div
                className="rounded-lg p-3.5 flex flex-col gap-1.5 text-xs"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  border: "1px solid var(--id-border)",
                }}
              >
                <div className="font-semibold" style={{ color: "var(--id-heading)" }}>
                  Layanan Gudang Pusat Surabaya
                </div>
                <div style={{ color: "var(--id-text-muted)" }}>Jam Operasional: {operatingHours}</div>
                <div className="font-mono" style={{ color: "var(--id-text)" }}>
                  WhatsApp: {whatsappCs} • {supportEmail}
                </div>
              </div>

              {/* Preview Checkout Notice */}
              {unboxingNoticeEnabled && (
                <div
                  className="rounded-lg p-3.5 flex items-start gap-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--id-tint)",
                    border: "1px solid var(--id-primary)",
                    color: "var(--id-text)",
                  }}
                >
                  <span className="shrink-0 mt-0.5" style={{ color: "var(--id-primary)" }}>
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold" style={{ color: "var(--id-heading)" }}>
                      Wajib Video Unboxing Paket
                    </span>
                    <span className="leading-relaxed">{unboxingNoticeText}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

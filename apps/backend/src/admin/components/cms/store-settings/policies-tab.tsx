import type { StorePoliciesConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard } from "../../ui"
import { CmsAddButton, CmsTextField, cmsInputClass, cmsInputStyle } from "../shared"
import { ReturnClaimPolicyCard } from "./return-claim-policy-card"
import { StorefrontCopyCard } from "./storefront-copy-card"

interface Props {
  value: StorePoliciesConfig
  disabled: boolean
  onChange: (updater: (cur: StorePoliciesConfig) => StorePoliciesConfig) => void
}

export function PoliciesTab({ value, disabled, onChange }: Props) {
  const set = (patch: Partial<StorePoliciesConfig>) => onChange((cur) => ({ ...cur, ...patch }))
  const points = value.unboxingPolicyPoints ?? []

  const whatsappPreview = (value.pdpWhatsappTemplate || "")
    .replace(/\{\{title\}\}/g, "Spuit Steril 3 ml Terumo")
    .replace(/\{\{variant\}\}/g, "Box isi 100 pcs")
    .replace(/\{\{sku\}\}/g, "TRM-SP3-100")
    .replace(/\{\{nie\}\}/g, "KEMENKES RI AKL 20902123456")

  const movePoint = (from: number, to: number) => {
    if (to < 0 || to >= points.length) return
    const next = [...points]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    set({ unboxingPolicyPoints: next })
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionCard
        number={1}
        title="Ringkasan Kurir & Template WhatsApp"
        subtitle="Tampil di halaman produk dan menjadi pesan otomatis saat pembeli menekan tombol Tanya via WhatsApp."
      >
        <div className="flex flex-col gap-4">
          <CmsTextField
            label="Ringkasan Pengiriman (Halaman Produk)"
            multiline
            rows={2}
            value={value.pdpShippingSummary}
            maxLength={320}
            disabled={disabled}
            onChange={(v) => set({ pdpShippingSummary: v })}
          />
          <CmsTextField
            label="Template Pesan WhatsApp"
            multiline
            rows={3}
            value={value.pdpWhatsappTemplate}
            maxLength={500}
            disabled={disabled}
            hint="Variabel tersedia: {{title}}, {{variant}}, {{sku}}, {{nie}}."
            onChange={(v) => set({ pdpWhatsappTemplate: v })}
          />
          <div
            className="rounded-lg p-3 text-xs leading-relaxed"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text-muted)",
            }}
          >
            <span className="block font-semibold mb-1" style={{ color: "var(--id-text)" }}>
              Pratinjau Pesan WhatsApp:
            </span>
            {whatsappPreview || "-"}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        number={2}
        title="Tab: Panduan Penyimpanan & Keamanan Medis"
        subtitle="Konten global yang tampil seragam pada tab Panduan Penyimpanan di seluruh halaman produk."
      >
        <div className="flex flex-col gap-4">
          <CmsTextField
            label="Panduan Penyimpanan Produk"
            multiline
            rows={3}
            value={value.defaultStorageGuide}
            maxLength={600}
            disabled={disabled}
            onChange={(v) => set({ defaultStorageGuide: v })}
          />
          <CmsTextField
            label="Pemberitahuan Keamanan Medis"
            multiline
            rows={3}
            value={value.medicalSafetyNotice}
            maxLength={600}
            disabled={disabled}
            onChange={(v) => set({ medicalSafetyNotice: v })}
          />
        </div>
      </SectionCard>

      <SectionCard
        number={3}
        title="Tab: Garansi & Video Unboxing Paket"
        subtitle="Konten global yang tampil seragam pada tab Garansi & Video Unboxing di seluruh halaman produk serta kotak persetujuan Checkout."
      >
        <div className="flex flex-col gap-4">
          <CmsTextField
            label="Judul Kebijakan Unboxing (Halaman Produk)"
            value={value.unboxingPolicyTitle}
            maxLength={140}
            disabled={disabled}
            onChange={(v) => set({ unboxingPolicyTitle: v })}
          />
          <CmsTextField
            label="Deskripsi Kebijakan Unboxing (Halaman Produk)"
            multiline
            rows={3}
            value={value.unboxingPolicyBody}
            maxLength={800}
            disabled={disabled}
            onChange={(v) => set({ unboxingPolicyBody: v })}
          />

          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold" style={{ color: "var(--id-text)" }}>
              Poin Ketentuan Video Unboxing ({points.length} poin)
            </span>
            {points.map((point, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-6 text-center text-xs font-bold" style={{ color: "var(--id-text-muted)" }}>
                  {idx + 1}.
                </span>
                <input
                  value={point}
                  disabled={disabled}
                  maxLength={240}
                  onChange={(e) => {
                    const next = points.map((p, i) => (i === idx ? e.target.value : p))
                    set({ unboxingPolicyPoints: next })
                  }}
                  className={cmsInputClass}
                  style={cmsInputStyle}
                />
                <button
                  type="button"
                  disabled={disabled || idx === 0}
                  onClick={() => movePoint(idx, idx - 1)}
                  className="px-2 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                  style={cmsInputStyle}
                >
                  Naik
                </button>
                <button
                  type="button"
                  disabled={disabled || idx === points.length - 1}
                  onClick={() => movePoint(idx, idx + 1)}
                  className="px-2 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                  style={cmsInputStyle}
                >
                  Turun
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => set({ unboxingPolicyPoints: points.filter((_, i) => i !== idx) })}
                  className="px-2 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                  style={{ ...cmsInputStyle, color: "#ef4444" }}
                >
                  Hapus
                </button>
              </div>
            ))}
            <CmsAddButton
              label="Tambah Poin Ketentuan"
              disabled={disabled}
              onClick={() => set({ unboxingPolicyPoints: [...points, ""] })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <CmsTextField
              label="Label Checkbox Persetujuan Checkout"
              value={value.checkoutTermsLabel}
              maxLength={200}
              disabled={disabled}
              onChange={(v) => set({ checkoutTermsLabel: v })}
            />
            <CmsTextField
              label="Penjelasan Persetujuan Checkout"
              multiline
              rows={2}
              value={value.checkoutTermsDescription}
              maxLength={400}
              disabled={disabled}
              onChange={(v) => set({ checkoutTermsDescription: v })}
            />
          </div>
        </div>
      </SectionCard>

      <ReturnClaimPolicyCard value={value} disabled={disabled} set={set} />

      <StorefrontCopyCard value={value} disabled={disabled} set={set} />
    </div>
  )
}

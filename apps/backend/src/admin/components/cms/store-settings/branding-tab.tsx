import type { StoreBrandingConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard } from "../../ui"
import { CmsImageField, CmsTextField } from "../shared"

interface Props {
  value: StoreBrandingConfig
  disabled: boolean
  onChange: (updater: (cur: StoreBrandingConfig) => StoreBrandingConfig) => void
}

export function BrandingTab({ value, disabled, onChange }: Props) {
  const set = (patch: Partial<StoreBrandingConfig>) => onChange((cur) => ({ ...cur, ...patch }))
  const yearPreview = String(new Date().getFullYear())
  const renderedCopyright = (value.copyrightText || "").replace(/\{\{year\}\}/g, yearPreview)

  return (
    <div className="flex flex-col gap-5">
      <SectionCard
        number={1}
        title="Identitas Brand & Logo Toko"
        subtitle="Nama toko dan logo utama yang tampil di Header, Footer, dan metadata Storefront."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CmsTextField
            label="Nama Toko"
            value={value.storeName}
            maxLength={80}
            disabled={disabled}
            placeholder="Interdispo"
            onChange={(v) => set({ storeName: v })}
          />
          <CmsTextField
            label="Teks Alternatif Logo (Alt)"
            value={value.logoAlt}
            maxLength={120}
            disabled={disabled}
            placeholder="Logo Interdispo Alat Kesehatan"
            onChange={(v) => set({ logoAlt: v })}
          />
        </div>
        <CmsImageField
          label="Logo Toko"
          value={value.logoUrl}
          sizeGuide="360 x 100 px (PNG/WebP transparan)"
          aspectRatio="16 / 5"
          disabled={disabled}
          onChange={(v) => set({ logoUrl: v })}
        />
      </SectionCard>

      <SectionCard
        number={2}
        title="Tagline Footer & Hak Cipta"
        subtitle="Deskripsi singkat brand di kolom kiri Footer serta teks hak cipta."
      >
        <div className="flex flex-col gap-4">
          <CmsTextField
            label="Tagline Footer"
            multiline
            rows={3}
            value={value.footerTagline}
            maxLength={320}
            disabled={disabled}
            onChange={(v) => set({ footerTagline: v })}
          />
          <CmsTextField
            label="Teks Hak Cipta"
            value={value.copyrightText}
            maxLength={160}
            disabled={disabled}
            hint={`Gunakan {{year}} untuk tahun otomatis. Pratinjau: ${renderedCopyright || "-"}`}
            onChange={(v) => set({ copyrightText: v })}
          />
        </div>
      </SectionCard>

      <SectionCard
        number={3}
        title="SEO Bawaan"
        subtitle="Judul dan deskripsi untuk beranda dan halaman yang belum punya pengaturan SEO sendiri."
      >
        <div className="flex flex-col gap-4">
          <CmsTextField
            label="Judul SEO Bawaan"
            value={value.defaultSeoTitle}
            maxLength={160}
            disabled={disabled}
            onChange={(v) => set({ defaultSeoTitle: v })}
          />
          <CmsTextField
            label="Deskripsi SEO Bawaan"
            multiline
            rows={3}
            value={value.defaultSeoDescription}
            maxLength={320}
            disabled={disabled}
            onChange={(v) => set({ defaultSeoDescription: v })}
          />
        </div>
      </SectionCard>
    </div>
  )
}

import type { BestSellersConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard, ToggleSwitch } from "../../ui"
import { CmsTextField } from "../shared"

interface Props {
  value: BestSellersConfig
  disabled: boolean
  onChange: (updater: (cur: BestSellersConfig) => BestSellersConfig) => void
}

export function BestSellersSettingsCard({ value, disabled, onChange }: Props) {
  const set = (patch: Partial<BestSellersConfig>) => onChange((cur) => ({ ...cur, ...patch }))

  return (
    <SectionCard number={1} title="Pengaturan Bagian" subtitle="Judul, subjudul, dan tautan blok Produk Terlaris di beranda storefront.">
      <div className="flex flex-col gap-3">
        <ToggleSwitch
          label="Tampilkan bagian Produk Terlaris"
          description="Matikan untuk menyembunyikan seluruh slider Produk Terlaris dari beranda."
          checked={value.enabled}
          disabled={disabled}
          onChange={(v) => set({ enabled: v })}
        />
        <CmsTextField
          label="Judul Bagian"
          value={value.heading}
          maxLength={80}
          disabled={disabled}
          onChange={(v) => set({ heading: v })}
        />
        <CmsTextField
          label="Subjudul Bagian"
          multiline
          rows={2}
          value={value.subheading}
          maxLength={200}
          disabled={disabled}
          onChange={(v) => set({ subheading: v })}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsTextField
            label="Teks Tombol"
            value={value.ctaLabel}
            maxLength={40}
            disabled={disabled}
            onChange={(v) => set({ ctaLabel: v })}
          />
          <CmsTextField
            label="Tautan Tujuan"
            href
            mono
            value={value.ctaHref}
            disabled={disabled}
            onChange={(v) => set({ ctaHref: v })}
          />
        </div>
      </div>
    </SectionCard>
  )
}

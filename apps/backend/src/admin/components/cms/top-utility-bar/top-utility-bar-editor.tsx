import type { TopUtilityBarConfig, TopUtilityBarItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsAddButton,
  CmsColorField,
  CmsIconPicker,
  CmsItemCard,
  CmsItemToolbar,
  CmsSelectField,
  CmsStatusPill,
  CmsTextField,
  generateCmsId,
  moveItem,
  resequence,
} from "../shared"

/** Storefront icon accent classes with hex equivalents for the preview. */
export const UTILITY_ACCENTS = [
  { value: "text-brand-teal", label: "Teal", hex: "#05B2B0" },
  { value: "text-brand-sky", label: "Sky", hex: "#09ACE2" },
  { value: "text-white", label: "Putih", hex: "#FFFFFF" },
  { value: "text-amber-300", label: "Kuning", hex: "#FCD34D" },
]

export const UTILITY_ICONS = ["ShieldCheck", "Truck", "Clock", "MapPin", "PackageCheck", "Phone", "Sparkles", "HeartPulse", "CheckCircle2"]

interface Props {
  value: TopUtilityBarConfig
  disabled: boolean
  onChange: (updater: (cur: TopUtilityBarConfig) => TopUtilityBarConfig) => void
}

export function TopUtilityBarEditor({ value, disabled, onChange }: Props) {
  const patchItem = (index: number, next: Partial<TopUtilityBarItem>) =>
    onChange((cur) => ({ ...cur, items: cur.items.map((it, i) => (i === index ? { ...it, ...next } : it)) }))
  const setPill = (next: Partial<TopUtilityBarConfig["statusPill"]>) =>
    onChange((cur) => ({ ...cur, statusPill: { ...cur.statusPill, ...next } }))

  return (
    <>
      <SectionCard number={1} title="Bilah Informasi Atas" subtitle="Bilah navy paling atas di setiap halaman storefront.">
        <ToggleSwitch label="Tampilkan bilah informasi atas" checked={value.enabled} disabled={disabled} onChange={(v) => onChange((c) => ({ ...c, enabled: v }))} />
      </SectionCard>

      <SectionCard number={2} title="Item Informasi (kiri)" subtitle="Maksimal 6 item. Atur tampilannya per ukuran layar.">
        <div className="flex flex-col gap-4">
          {value.items.map((item, index) => (
            <CmsItemCard key={item.id} title={item.text || "Item tanpa teks"} badge={<CmsStatusPill active={item.isActive} />}>
              <CmsItemToolbar
                index={index}
                total={value.items.length}
                disabled={disabled}
                onMove={(from, to) => onChange((cur) => ({ ...cur, items: moveItem(cur.items, from, to) }))}
                onRemove={() => onChange((cur) => ({ ...cur, items: resequence(cur.items.filter((_, i) => i !== index)) }))}
              />
              <ToggleSwitch label="Tampilkan item" checked={item.isActive} disabled={disabled} onChange={(v) => patchItem(index, { isActive: v })} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <CmsTextField label="Teks" value={item.text} maxLength={120} disabled={disabled} onChange={(v) => patchItem(index, { text: v })} />
                <CmsTextField
                  label="Tautan (opsional)"
                  href
                  optional
                  mono
                  value={item.href ?? ""}
                  disabled={disabled}
                  onChange={(v) => patchItem(index, { href: v.trim() ? v : null })}
                />
                <CmsSelectField
                  label="Tampil Mulai Layar"
                  value={item.visibility}
                  disabled={disabled}
                  options={[
                    { value: "always", label: "Semua layar (termasuk ponsel)" },
                    { value: "md", label: "Tablet ke atas" },
                    { value: "lg", label: "Desktop saja" },
                  ]}
                  onChange={(v) => patchItem(index, { visibility: v })}
                />
                <CmsSelectField
                  label="Warna Ikon"
                  value={item.iconColorClass}
                  disabled={disabled}
                  options={UTILITY_ACCENTS.map((a) => ({ value: a.value, label: a.label }))}
                  onChange={(v) => patchItem(index, { iconColorClass: v })}
                />
              </div>
              <CmsIconPicker value={item.iconName} options={UTILITY_ICONS} disabled={disabled} onChange={(v) => patchItem(index, { iconName: v })} />
            </CmsItemCard>
          ))}
          <CmsAddButton
            label="Tambah Item"
            disabled={disabled || value.items.length >= 6}
            onClick={() =>
              onChange((cur) => ({
                ...cur,
                items: [
                  ...cur.items,
                  {
                    id: generateCmsId("util"),
                    iconName: "ShieldCheck",
                    iconColorClass: "text-brand-teal",
                    text: "Informasi baru",
                    href: null,
                    visibility: "lg",
                    isActive: false,
                    sortOrder: cur.items.length + 1,
                  },
                ],
              }))
            }
          />
        </div>
      </SectionCard>

      <SectionCard number={3} title="Label Status (kanan)" subtitle="Label status layanan di sisi kanan, tampil mulai layar tablet.">
        <div className="flex flex-col gap-3">
          <ToggleSwitch label="Tampilkan label status" checked={value.statusPill.enabled} disabled={disabled} onChange={(v) => setPill({ enabled: v })} />
          <CmsTextField label="Label" value={value.statusPill.label} maxLength={60} disabled={disabled} onChange={(v) => setPill({ label: v })} />
          <ToggleSwitch label="Animasi titik berdenyut" checked={value.statusPill.showPulse} disabled={disabled} onChange={(v) => setPill({ showPulse: v })} />
          <CmsColorField
            label="Warna Titik"
            value={value.statusPill.dotColor}
            disabled={disabled}
            presets={[
              { value: "#05B2B0", label: "Teal" },
              { value: "#22C55E", label: "Hijau" },
              { value: "#F59E0B", label: "Kuning" },
              { value: "#EF4444", label: "Merah" },
            ]}
            onChange={(v) => setPill({ dotColor: v })}
          />
        </div>
      </SectionCard>
    </>
  )
}

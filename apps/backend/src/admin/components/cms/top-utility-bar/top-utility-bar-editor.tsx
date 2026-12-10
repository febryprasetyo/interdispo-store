import type { TopUtilityBarConfig, TopUtilityBarItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsColorField,
  CmsIconPicker,
  CmsIcon,
  CmsListEditor,
  CmsSelectField,
  CmsTextField,
  generateCmsId,
  moveItem,
  resequence,
} from "../shared"
import { utilityItemSummary } from "./top-utility-bar-summary"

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
  /** Row positions with server validation issues (from `itemIndexesWithIssues(issues, "items")`). */
  errorIndexes?: number[]
  onChange: (updater: (cur: TopUtilityBarConfig) => TopUtilityBarConfig) => void
}

const MAX_ITEMS = 6

function newItem(sortOrder: number): TopUtilityBarItem {
  return {
    id: generateCmsId("util"),
    iconName: "ShieldCheck",
    iconColorClass: "text-brand-teal",
    text: "Informasi baru",
    href: null,
    visibility: "lg",
    isActive: false,
    sortOrder,
  }
}

export function TopUtilityBarEditor({ value, disabled, errorIndexes, onChange }: Props) {
  const patchItem = (index: number, next: Partial<TopUtilityBarItem>) =>
    onChange((cur) => ({ ...cur, items: cur.items.map((it, i) => (i === index ? { ...it, ...next } : it)) }))
  const setPill = (next: Partial<TopUtilityBarConfig["statusPill"]>) =>
    onChange((cur) => ({ ...cur, statusPill: { ...cur.statusPill, ...next } }))

  return (
    <>
      <SectionCard number={1} title="Baris Promo Atas" subtitle="Bilah navy paling atas di setiap halaman storefront.">
        <ToggleSwitch label="Tampilkan bilah informasi atas" checked={value.enabled} disabled={disabled} onChange={(v) => onChange((c) => ({ ...c, enabled: v }))} />
      </SectionCard>

      <SectionCard number={2} title="Item Informasi (kiri)" subtitle="Maksimal 6 item. Atur tampilannya per ukuran layar.">
        <CmsListEditor<TopUtilityBarItem>
          items={value.items}
          getKey={(item) => item.id}
          disabled={disabled}
          maxItems={MAX_ITEMS}
          addLabel="Tambah Item"
          errorIndexes={errorIndexes}
          summarize={(item) => {
            const s = utilityItemSummary(item)
            return {
              title: s.title,
              subtitle: s.subtitle,
              active: s.active,
              leading: <CmsIcon name={s.iconName} />,
            }
          }}
          onToggleActive={(index, next) => patchItem(index, { isActive: next })}
          onMove={(from, to) => onChange((cur) => ({ ...cur, items: moveItem(cur.items, from, to) }))}
          onRemove={(index) => onChange((cur) => ({ ...cur, items: resequence(cur.items.filter((_, i) => i !== index)) }))}
          onAdd={() => {
            const created = newItem(value.items.length + 1)
            onChange((cur) => ({ ...cur, items: [...cur.items, { ...created, sortOrder: cur.items.length + 1 }] }))
            return created
          }}
          renderEditor={(item, index) => (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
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
              <div className="md:col-span-2">
                <CmsIconPicker value={item.iconName} options={UTILITY_ICONS} disabled={disabled} onChange={(v) => patchItem(index, { iconName: v })} />
              </div>
            </div>
          )}
        />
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

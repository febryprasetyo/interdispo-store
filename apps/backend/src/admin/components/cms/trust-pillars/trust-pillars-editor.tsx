import type { TrustPillarConfigItem, TrustPillarsConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { AdminFeedbackBanner, SectionCard } from "../../ui"
import {
  CmsFieldShell,
  CmsIcon,
  CmsIconPicker,
  CmsListEditor,
  CmsTextField,
  generateCmsId,
  moveItem,
  resequence,
} from "../shared"
import { trustPillarSummary } from "./trust-pillars-summary"

/** Storefront Tailwind token pairs with hex equivalents for the admin preview. */
export const PILLAR_PALETTES = [
  { label: "Biru Klinis", iconBg: "bg-brand-tint", iconColor: "text-brand-primary", bg: "#EEF5FC", fg: "#014EA2" },
  { label: "Navy", iconBg: "bg-brand-tint", iconColor: "text-brand-navy", bg: "#EEF5FC", fg: "#01244D" },
  { label: "Teal", iconBg: "bg-[#ECFDF5]", iconColor: "text-brand-teal-dark", bg: "#ECFDF5", fg: "#048987" },
  { label: "Hijau", iconBg: "bg-[#ECFDF5]", iconColor: "text-success", bg: "#ECFDF5", fg: "#15803D" },
]

export function findPillarPalette(item: Pick<TrustPillarConfigItem, "iconBg" | "iconColor">) {
  return PILLAR_PALETTES.find((p) => p.iconBg === item.iconBg && p.iconColor === item.iconColor) ?? PILLAR_PALETTES[0]
}

interface TrustPillarsEditorProps {
  value: TrustPillarsConfig
  disabled: boolean
  /** Row positions with server validation issues (from `itemIndexesWithIssues(issues, "items")`). */
  errorIndexes?: number[]
  onChange: (updater: (cur: TrustPillarsConfig) => TrustPillarsConfig) => void
}

const MAX_PILLARS = 8

export function TrustPillarsEditor({ value, disabled, errorIndexes, onChange }: TrustPillarsEditorProps) {
  const activeCount = value.items.filter((i) => i.isActive).length
  const patch = (index: number, next: Partial<TrustPillarConfigItem>) =>
    onChange((cur) => ({ ...cur, items: cur.items.map((it, i) => (i === index ? { ...it, ...next } : it)) }))

  const newItem = (count: number): TrustPillarConfigItem => ({
    id: generateCmsId("pillar"),
    title: "Keunggulan Baru",
    description: "Jelaskan keunggulan layanan secara singkat.",
    iconName: "ShieldCheck",
    iconBg: PILLAR_PALETTES[0].iconBg,
    iconColor: PILLAR_PALETTES[0].iconColor,
    isActive: false,
    sortOrder: count + 1,
  })

  return (
    <SectionCard number={1} title="Kartu Keunggulan" subtitle="Tampil dalam 4 kolom di bawah banner utama.">
      <div className="flex flex-col gap-3">
        {activeCount !== 4 ? (
          <AdminFeedbackBanner
            type="warning"
            message={`Saat ini ${activeCount} kartu aktif. Tata letak storefront paling rapi dengan tepat 4 kartu aktif.`}
          />
        ) : null}
        <CmsListEditor<TrustPillarConfigItem>
          items={value.items}
          getKey={(item) => item.id}
          disabled={disabled}
          maxItems={MAX_PILLARS}
          addLabel="Tambah Kartu"
          errorIndexes={errorIndexes}
          summarize={(item) => {
            const s = trustPillarSummary(item)
            const palette = findPillarPalette(item)
            return {
              title: s.title,
              subtitle: s.subtitle,
              active: s.active,
              leading: (
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-md"
                  style={{ backgroundColor: palette.bg, color: palette.fg }}
                >
                  <CmsIcon name={s.iconName} />
                </span>
              ),
            }
          }}
          onToggleActive={(index, next) => patch(index, { isActive: next })}
          onMove={(from, to) => onChange((cur) => ({ ...cur, items: moveItem(cur.items, from, to) }))}
          onRemove={(index) => onChange((cur) => ({ ...cur, items: resequence(cur.items.filter((_, i) => i !== index)) }))}
          onAdd={() => {
            const created = newItem(value.items.length)
            onChange((cur) => ({ ...cur, items: [...cur.items, { ...created, sortOrder: cur.items.length + 1 }] }))
            return created
          }}
          renderEditor={(item, index) => {
            const palette = findPillarPalette(item)
            return (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <CmsTextField label="Judul" value={item.title} maxLength={60} disabled={disabled} onChange={(v) => patch(index, { title: v })} />
                <CmsTextField
                  label="Tautan (opsional)"
                  value={item.href ?? ""}
                  placeholder="/lokasi-toko"
                  href
                  optional
                  maxLength={500}
                  disabled={disabled}
                  hint="Kosongkan agar kartu tidak bisa diklik. Contoh: /lokasi-toko, /katalog."
                  onChange={(v) => patch(index, { href: v.trim() === "" ? null : v })}
                />
                <div className="md:col-span-2">
                  <CmsTextField label="Deskripsi" value={item.description} maxLength={160} disabled={disabled} onChange={(v) => patch(index, { description: v })} />
                </div>
                <CmsIconPicker value={item.iconName} disabled={disabled} onChange={(v) => patch(index, { iconName: v })} />
                <CmsFieldShell label="Warna">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PILLAR_PALETTES.map((p) => {
                      const selected = p === palette
                      return (
                        <button
                          key={p.label}
                          type="button"
                          title={p.label}
                          aria-label={p.label}
                          aria-pressed={selected}
                          disabled={disabled}
                          onClick={() => patch(index, { iconBg: p.iconBg, iconColor: p.iconColor })}
                          className="h-[18px] w-[18px] cursor-pointer rounded-full disabled:cursor-not-allowed disabled:opacity-60"
                          style={{
                            background: p.bg,
                            border: `2px solid ${p.fg}`,
                            boxShadow: selected ? "0 0 0 2px var(--id-surface), 0 0 0 4px var(--id-primary)" : "none",
                          }}
                        />
                      )
                    })}
                  </div>
                </CmsFieldShell>
              </div>
            )
          }}
        />
      </div>
    </SectionCard>
  )
}

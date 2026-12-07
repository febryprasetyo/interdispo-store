import type { TrustPillarConfigItem, TrustPillarsConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { AdminFeedbackBanner, SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsAddButton,
  CmsFieldShell,
  CmsIconPicker,
  CmsItemCard,
  CmsItemToolbar,
  CmsStatusPill,
  CmsTextField,
  generateCmsId,
  moveItem,
  resequence,
} from "../shared"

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
  onChange: (updater: (cur: TrustPillarsConfig) => TrustPillarsConfig) => void
}

export function TrustPillarsEditor({ value, disabled, onChange }: TrustPillarsEditorProps) {
  const activeCount = value.items.filter((i) => i.isActive).length
  const patch = (index: number, next: Partial<TrustPillarConfigItem>) =>
    onChange((cur) => ({ ...cur, items: cur.items.map((it, i) => (i === index ? { ...it, ...next } : it)) }))

  return (
    <SectionCard number={1} title="Kartu Keunggulan" subtitle="Tampil dalam 4 kolom di bawah banner utama.">
      <div className="flex flex-col gap-4">
        {activeCount !== 4 ? (
          <AdminFeedbackBanner
            type="warning"
            message={`Saat ini ${activeCount} kartu aktif. Tata letak storefront paling rapi dengan tepat 4 kartu aktif.`}
          />
        ) : null}
        {value.items.map((item, index) => {
          const palette = findPillarPalette(item)
          return (
            <CmsItemCard key={item.id} title={`Kartu ${index + 1}: ${item.title || "Tanpa judul"}`} badge={<CmsStatusPill active={item.isActive} />}>
              <CmsItemToolbar
                index={index}
                total={value.items.length}
                disabled={disabled}
                onMove={(from, to) => onChange((cur) => ({ ...cur, items: moveItem(cur.items, from, to) }))}
                onRemove={() => onChange((cur) => ({ ...cur, items: resequence(cur.items.filter((_, i) => i !== index)) }))}
              />
              <ToggleSwitch label="Tampilkan kartu" checked={item.isActive} disabled={disabled} onChange={(v) => patch(index, { isActive: v })} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <CmsTextField label="Judul" value={item.title} maxLength={60} disabled={disabled} onChange={(v) => patch(index, { title: v })} />
                <CmsTextField label="Deskripsi" value={item.description} maxLength={160} disabled={disabled} onChange={(v) => patch(index, { description: v })} />
                <CmsTextField
                  label="Tautan Kartu (opsional)"
                  value={item.href ?? ""}
                  placeholder="/lokasi-toko"
                  href
                  optional
                  maxLength={500}
                  disabled={disabled}
                  hint="Kosongkan agar kartu tidak bisa diklik. Contoh: /lokasi-toko, /katalog, /edukasi."
                  onChange={(v) => patch(index, { href: v.trim() === "" ? null : v })}
                />
              </div>
              <CmsIconPicker value={item.iconName} disabled={disabled} onChange={(v) => patch(index, { iconName: v })} />
              <CmsFieldShell label="Palet Warna Ikon">
                <div className="flex flex-wrap gap-2">
                  {PILLAR_PALETTES.map((p) => {
                    const active = p === palette
                    return (
                      <button
                        key={p.label}
                        type="button"
                        disabled={disabled}
                        onClick={() => patch(index, { iconBg: p.iconBg, iconColor: p.iconColor })}
                        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
                        style={{
                          border: `${active ? 2 : 1}px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
                          backgroundColor: "var(--id-surface)",
                          color: "var(--id-text)",
                        }}
                      >
                        <span className="w-4 h-4 rounded" style={{ backgroundColor: p.bg, border: `2px solid ${p.fg}` }} />
                        {p.label}
                      </button>
                    )
                  })}
                </div>
              </CmsFieldShell>
            </CmsItemCard>
          )
        })}
        <CmsAddButton
          label="Tambah Kartu"
          disabled={disabled || value.items.length >= 8}
          onClick={() =>
            onChange((cur) => ({
              ...cur,
              items: [
                ...cur.items,
                {
                  id: generateCmsId("pillar"),
                  title: "Keunggulan Baru",
                  description: "Jelaskan keunggulan layanan secara singkat.",
                  iconName: "ShieldCheck",
                  iconBg: PILLAR_PALETTES[0].iconBg,
                  iconColor: PILLAR_PALETTES[0].iconColor,
                  isActive: false,
                  sortOrder: cur.items.length + 1,
                },
              ],
            }))
          }
        />
      </div>
    </SectionCard>
  )
}

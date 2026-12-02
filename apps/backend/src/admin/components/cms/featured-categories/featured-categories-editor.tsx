import { useEffect, useState } from "react"
import type { FeaturedCategoriesConfig, FeaturedCategoryConfigItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { AdminFeedbackBanner, SectionCard, ToggleSwitch } from "../../ui"
import {
  type CmsLookupCategory,
  CmsIcon,
  CmsItemCard,
  CmsItemToolbar,
  CmsStatusPill,
  CmsTextField,
  fetchAdminCategories,
  generateCmsId,
  moveItem,
} from "../shared"

interface FeaturedCategoriesEditorProps {
  value: FeaturedCategoriesConfig
  disabled: boolean
  onChange: (updater: (cur: FeaturedCategoriesConfig) => FeaturedCategoriesConfig) => void
  onCategoriesLoaded?: (categories: CmsLookupCategory[]) => void
}

export function FeaturedCategoriesEditor({ value, disabled, onChange, onCategoriesLoaded }: FeaturedCategoriesEditorProps) {
  const [categories, setCategories] = useState<CmsLookupCategory[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAdminCategories()
      .then((list) => {
        setCategories(list)
        onCategoriesLoaded?.(list)
      })
      .catch((err: Error) => setError(err.message))
  }, [onCategoriesLoaded])

  const configured = new Set(value.items.map((i) => i.categorySlug))
  const unconfigured = categories.filter((c) => !configured.has(c.slug))
  const bySlug = new Map(categories.map((c) => [c.slug, c]))
  const patch = (index: number, next: Partial<FeaturedCategoryConfigItem>) =>
    onChange((cur) => ({ ...cur, items: cur.items.map((it, i) => (i === index ? { ...it, ...next } : it)) }))

  return (
    <>
      <SectionCard number={1} title="Judul Bagian" subtitle="Teks judul dan tautan 'Lihat Semua' di atas daftar kategori.">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <CmsTextField label="Judul" value={value.heading} maxLength={80} disabled={disabled} onChange={(v) => onChange((c) => ({ ...c, heading: v }))} />
          <CmsTextField label="Label Tautan" value={value.ctaLabel} maxLength={40} disabled={disabled} onChange={(v) => onChange((c) => ({ ...c, ctaLabel: v }))} />
          <CmsTextField label="Tautan" href mono value={value.ctaHref} disabled={disabled} onChange={(v) => onChange((c) => ({ ...c, ctaHref: v }))} />
        </div>
      </SectionCard>

      <SectionCard number={2} title="Kategori yang Ditampilkan" subtitle="Jumlah produk & varian diambil otomatis dari katalog.">
        <div className="flex flex-col gap-4">
          {error ? <AdminFeedbackBanner type="error" message={error} /> : null}
          {value.items.map((item, index) => {
            const cat = bySlug.get(item.categorySlug)
            const missing = categories.length > 0 && !cat
            return (
              <CmsItemCard
                key={item.id}
                title={item.labelOverride || cat?.name || item.categorySlug}
                badge={<CmsStatusPill active={item.isActive && !missing} inactiveLabel={missing ? "Kategori tidak ditemukan" : "Disembunyikan"} />}
              >
                <CmsItemToolbar
                  index={index}
                  total={value.items.length}
                  disabled={disabled}
                  onMove={(from, to) => onChange((cur) => ({ ...cur, items: moveItem(cur.items, from, to) }))}
                  onRemove={() => onChange((cur) => ({ ...cur, items: cur.items.filter((_, i) => i !== index) }))}
                />
                <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                  Slug: <span className="font-mono">{item.categorySlug}</span>
                  {cat ? ` • ${cat.skuCount} produk • ${cat.variantCount} varian` : ""}
                </p>
                <ToggleSwitch label="Tampilkan di beranda" checked={item.isActive} disabled={disabled} onChange={(v) => patch(index, { isActive: v })} />
                <CmsTextField
                  label="Nama Tampilan (opsional)"
                  value={item.labelOverride ?? ""}
                  maxLength={60}
                  disabled={disabled}
                  hint={`Kosongkan untuk memakai nama kategori: ${cat?.name ?? "-"}`}
                  onChange={(v) => patch(index, { labelOverride: v.trim() ? v : null })}
                />
                <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                  <span className="w-7 h-7 rounded-full flex items-center justify-center" style={{ backgroundColor: "var(--id-tint)", color: cat?.accentColor ?? "var(--id-primary)" }}>
                    <CmsIcon name={cat?.iconName ?? item.iconName} className="w-3.5 h-3.5" />
                  </span>
                  Ikon & warna mengikuti pengaturan kategori (Produk &gt; Kategori &gt; Tampilan di Storefront).
                </div>
              </CmsItemCard>
            )
          })}
          {unconfigured.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold" style={{ color: "var(--id-text-muted)" }}>
                Tambahkan kategori:
              </span>
              {unconfigured.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onChange((cur) => ({
                      ...cur,
                      items: [
                        ...cur.items,
                        {
                          id: generateCmsId("featured"),
                          categorySlug: c.slug,
                          labelOverride: null,
                          iconName: c.iconName,
                          isActive: true,
                          sortOrder: cur.items.length + 1,
                        },
                      ],
                    }))
                  }
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer disabled:opacity-45"
                  style={{ border: "1px dashed var(--id-primary)", color: "var(--id-primary)", backgroundColor: "var(--id-tint)" }}
                >
                  + {c.name}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </SectionCard>
    </>
  )
}

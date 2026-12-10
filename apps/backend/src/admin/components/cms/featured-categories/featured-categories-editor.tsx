import { useEffect, useState } from "react"
import type { FeaturedCategoriesConfig, FeaturedCategoryConfigItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { AdminFeedbackBanner, SectionCard } from "../../ui"
import {
  type CmsLookupCategory,
  CmsIcon,
  CmsListEditor,
  CmsTextField,
  fetchAdminCategories,
  generateCmsId,
  moveItem,
} from "../shared"
import { featuredCategorySummary } from "./featured-categories-summary"

interface FeaturedCategoriesEditorProps {
  value: FeaturedCategoriesConfig
  disabled: boolean
  /** Row positions with server validation issues (from `itemIndexesWithIssues(issues, "items")`). */
  errorIndexes?: number[]
  onChange: (updater: (cur: FeaturedCategoriesConfig) => FeaturedCategoriesConfig) => void
  onCategoriesLoaded?: (categories: CmsLookupCategory[]) => void
}

export function FeaturedCategoriesEditor({ value, disabled, errorIndexes, onChange, onCategoriesLoaded }: FeaturedCategoriesEditorProps) {
  const [categories, setCategories] = useState<CmsLookupCategory[]>([])
  const [error, setError] = useState<string | null>(null)
  const [openKey, setOpenKey] = useState<string | null>(null)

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
  const nameBySlug = Object.fromEntries(categories.map((c) => [c.slug, c.name]))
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
          <CmsListEditor<FeaturedCategoryConfigItem>
            items={value.items}
            getKey={(item) => item.id}
            disabled={disabled}
            errorIndexes={errorIndexes}
            openKey={openKey}
            emptyText="Belum ada kategori yang ditampilkan."
            summarize={(item) => {
              const cat = bySlug.get(item.categorySlug)
              const s = featuredCategorySummary(item, nameBySlug)
              const missing = categories.length > 0 && !cat
              return {
                title: s.title,
                subtitle: missing ? `${s.subtitle} (kategori tidak ditemukan)` : s.subtitle,
                active: s.active,
                leading: (
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full"
                    style={{ backgroundColor: "var(--id-tint)", color: cat?.accentColor ?? "var(--id-primary)" }}
                  >
                    <CmsIcon name={cat?.iconName ?? item.iconName} className="h-3.5 w-3.5" />
                  </span>
                ),
              }
            }}
            onToggleActive={(index, next) => patch(index, { isActive: next })}
            onMove={(from, to) => onChange((cur) => ({ ...cur, items: moveItem(cur.items, from, to) }))}
            onRemove={(index) => onChange((cur) => ({ ...cur, items: cur.items.filter((_, i) => i !== index) }))}
            renderEditor={(item, index) => {
              const cat = bySlug.get(item.categorySlug)
              return (
                <div className="flex flex-col gap-3">
                  <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                    Slug: <span className="font-mono">{item.categorySlug}</span>
                    {cat ? ` • ${cat.skuCount} produk • ${cat.variantCount} varian` : ""}
                  </p>
                  <CmsTextField
                    label="Nama Tampilan (opsional)"
                    value={item.labelOverride ?? ""}
                    maxLength={60}
                    disabled={disabled}
                    hint={`Kosongkan untuk memakai nama kategori: ${cat?.name ?? "-"}`}
                    onChange={(v) => patch(index, { labelOverride: v.trim() ? v : null })}
                  />
                  <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                    Ikon & warna mengikuti pengaturan kategori (Produk &gt; Kategori &gt; Tampilan di Storefront).
                  </p>
                </div>
              )
            }}
          />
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
                  onClick={() => {
                    // Fresh id per add, so openKey always changes and the new row opens.
                    const id = generateCmsId("featured")
                    onChange((cur) => ({
                      ...cur,
                      items: [
                        ...cur.items,
                        {
                          id,
                          categorySlug: c.slug,
                          labelOverride: null,
                          iconName: c.iconName,
                          isActive: true,
                          sortOrder: cur.items.length + 1,
                        },
                      ],
                    }))
                    setOpenKey(id)
                  }}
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

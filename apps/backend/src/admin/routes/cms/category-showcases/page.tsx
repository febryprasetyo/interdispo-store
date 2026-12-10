import { useEffect, useState } from "react"
import "../../../styles/interdispo-admin.css"
import { showcaseSummary } from "../../../components/cms/category-showcases/category-showcases-summary"
import { ShowcaseItemEditor } from "../../../components/cms/category-showcases/showcase-item-editor"
import {
  CmsListEditor,
  CmsSectionPage,
  fetchAdminCategories,
  generateCmsId,
  itemIndexesWithIssues,
  moveItem,
  resequence,
  type CategoryShowcaseConfigItem,
  type CmsLookupCategory,
  type CmsSectionRenderArgs,
} from "../../../components/cms/shared"
import { AdminFeedbackBanner, BuildingStorefront, SectionCard } from "../../../components/ui"

function newShowcase(sortOrder: number, slug: string): CategoryShowcaseConfigItem {
  return {
    id: generateCmsId("showcase"),
    sectionTitle: "Showcase Kategori Baru",
    kiker: "Pilihan",
    bannerTitle: "Judul Banner",
    bannerImage: "",
    categorySlug: slug,
    variant: "blue",
    selectionMode: "auto_category",
    productIds: [],
    sourceCategories: [{ slug, limit: 4 }],
    kikerColor: null,
    titleColor: null,
    buttonBgColor: null,
    buttonTextColor: null,
    isActive: false,
    sortOrder,
  }
}

function ShowcasesEditor({ draft, disabled, issues, update }: CmsSectionRenderArgs<"category_showcases">) {
  const [categories, setCategories] = useState<CmsLookupCategory[]>([])
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    fetchAdminCategories().then(setCategories).catch((err: Error) => setError(err.message))
  }, [])

  const errorIndexes = itemIndexesWithIssues(issues, "items")
  const patch = (index: number, next: Partial<CategoryShowcaseConfigItem>) =>
    update((cur) => ({ ...cur, items: cur.items.map((it, i) => (i === index ? { ...it, ...next } : it)) }))

  return (
    <SectionCard number={1} title="Daftar Etalase" subtitle="Setiap etalase berisi 1 banner dan maksimal 4 produk. Disarankan 3 etalase aktif.">
      <div className="flex flex-col gap-3">
        {error ? <AdminFeedbackBanner type="error" message={error} /> : null}
        <CmsListEditor<CategoryShowcaseConfigItem>
          items={draft.items}
          getKey={(item) => item.id}
          disabled={disabled}
          maxItems={6}
          addLabel="Tambah Etalase"
          errorIndexes={errorIndexes}
          summarize={(item) => {
            const s = showcaseSummary(item)
            return {
              title: s.title,
              subtitle: s.subtitle,
              active: s.active,
              leading: s.imageUrl ? (
                <img src={s.imageUrl} alt="" className="h-5 w-10 rounded-sm object-cover" />
              ) : (
                <span aria-hidden="true" className="block h-5 w-10 rounded-sm border border-[var(--id-border)] bg-[var(--id-surface-muted)]" />
              ),
            }
          }}
          onToggleActive={(index, next) => patch(index, { isActive: next })}
          onMove={(from, to) => update((cur) => ({ ...cur, items: moveItem(cur.items, from, to) }))}
          onRemove={(index) => update((cur) => ({ ...cur, items: resequence(cur.items.filter((_, i) => i !== index)) }))}
          onAdd={() => {
            const created = newShowcase(draft.items.length + 1, categories[0]?.slug ?? "wound-care-bedah")
            update((cur) => ({ ...cur, items: [...cur.items, { ...created, sortOrder: cur.items.length + 1 }] }))
            return created
          }}
          renderEditor={(item, index) => (
            <ShowcaseItemEditor item={item} index={index} categories={categories} disabled={disabled} onPatch={(p) => patch(index, p)} />
          )}
        />
      </div>
    </SectionCard>
  )
}

export default function CmsCategoryShowcasesPage() {
  return (
    <CmsSectionPage
      sectionKey="category_showcases"
      icon={<BuildingStorefront className="w-4 h-4" />}
      title="Etalase Kategori"
      subtitle="Kelola etalase kategori di beranda: banner, warna, dan produk yang tampil (otomatis atau manual)."
      renderEditor={(args) => <ShowcasesEditor {...args} />}
    />
  )
}

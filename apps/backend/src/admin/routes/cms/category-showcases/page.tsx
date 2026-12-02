import { useEffect, useState } from "react"
import "../../../styles/interdispo-admin.css"
import { ShowcaseCardEditor } from "../../../components/cms/category-showcases/showcase-card-editor"
import { ShowcaseStorefrontPreview } from "../../../components/cms/category-showcases/showcase-storefront-preview"
import {
  CmsAddButton,
  CmsItemCard,
  CmsItemToolbar,
  CmsSectionPage,
  CmsStatusPill,
  fetchAdminCategories,
  generateCmsId,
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
    bannerImage: "/images/showcase-p3k-luka.jpg",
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

function ShowcasesEditor({ draft, disabled, update }: CmsSectionRenderArgs<"category_showcases">) {
  const [categories, setCategories] = useState<CmsLookupCategory[]>([])
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    fetchAdminCategories().then(setCategories).catch((err: Error) => setError(err.message))
  }, [])

  const patch = (index: number, next: Partial<CategoryShowcaseConfigItem>) =>
    update((cur) => ({ ...cur, items: cur.items.map((it, i) => (i === index ? { ...it, ...next } : it)) }))

  return (
    <SectionCard number={1} title="Daftar Etalase" subtitle="Setiap etalase berisi 1 banner dan maksimal 4 produk. Disarankan 3 etalase aktif.">
      <div className="flex flex-col gap-4">
        {error ? <AdminFeedbackBanner type="error" message={error} /> : null}
        {draft.items.map((item, index) => (
          <CmsItemCard key={item.id} title={`Showcase ${index + 1}: ${item.sectionTitle}`} badge={<CmsStatusPill active={item.isActive} />}>
            <CmsItemToolbar
              index={index}
              total={draft.items.length}
              disabled={disabled}
              onMove={(from, to) => update((cur) => ({ ...cur, items: moveItem(cur.items, from, to) }))}
              onRemove={() => update((cur) => ({ ...cur, items: resequence(cur.items.filter((_, i) => i !== index)) }))}
            />
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-6 min-w-0">
                <ShowcaseCardEditor item={item} categories={categories} disabled={disabled} onPatch={(p) => patch(index, p)} />
              </div>
              <div className="xl:col-span-6 xl:sticky xl:top-4 min-w-0 flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--id-text-muted)" }}>
                  Pratinjau Storefront: Showcase {index + 1}
                </span>
                <ShowcaseStorefrontPreview item={item} />
              </div>
            </div>
          </CmsItemCard>
        ))}
        <CmsAddButton
          label="Tambah Etalase"
          disabled={disabled || draft.items.length >= 6}
          onClick={() =>
            update((cur) => ({
              ...cur,
              items: [...cur.items, newShowcase(cur.items.length + 1, categories[0]?.slug ?? "wound-care-bedah")],
            }))
          }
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

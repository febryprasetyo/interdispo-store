import { useState } from "react"
import "../../../styles/interdispo-admin.css"
import { FeaturedCategoriesEditor } from "../../../components/cms/featured-categories/featured-categories-editor"
import { FeaturedCategoriesPreview } from "../../../components/cms/featured-categories/featured-categories-preview"
import { type CmsLookupCategory, CmsSectionPage, itemIndexesWithIssues } from "../../../components/cms/shared"
import { Tag } from "../../../components/ui"

export default function CmsFeaturedCategoriesPage() {
  const [categories, setCategories] = useState<CmsLookupCategory[]>([])
  return (
    <CmsSectionPage
      sectionKey="featured_categories"
      icon={<Tag className="w-4 h-4" />}
      title="Kategori Unggulan"
      subtitle="Pilih, urutkan, dan beri ikon kategori produk yang tampil di beranda storefront."
      renderEditor={({ draft, disabled, issues, update }) => (
        <FeaturedCategoriesEditor value={draft} disabled={disabled} errorIndexes={itemIndexesWithIssues(issues, "items")} onChange={update} onCategoriesLoaded={setCategories} />
      )}
      renderPreview={(draft) => <FeaturedCategoriesPreview value={draft} categories={categories} />}
    />
  )
}

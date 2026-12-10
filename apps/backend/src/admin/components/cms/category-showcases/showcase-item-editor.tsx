import type { CategoryShowcaseConfigItem, CmsLookupCategory } from "../shared"
import { ShowcaseCardEditor } from "./showcase-card-editor"
import { ShowcaseStorefrontPreview } from "./showcase-storefront-preview"

interface Props {
  item: CategoryShowcaseConfigItem
  index: number
  categories: CmsLookupCategory[]
  disabled: boolean
  onPatch: (patch: Partial<CategoryShowcaseConfigItem>) => void
}

/** Expanded body of one Etalase Kategori row: fields on the left, storefront preview on the right. */
export function ShowcaseItemEditor({ item, index, categories, disabled, onPatch }: Props) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-6 min-w-0">
        <ShowcaseCardEditor item={item} categories={categories} disabled={disabled} onPatch={onPatch} />
      </div>
      <div className="xl:col-span-6 xl:sticky xl:top-4 min-w-0 flex flex-col gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--id-text-muted)" }}>
          Pratinjau Storefront: Showcase {index + 1}
        </span>
        <ShowcaseStorefrontPreview item={item} />
      </div>
    </div>
  )
}

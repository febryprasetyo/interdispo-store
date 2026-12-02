import type { FeaturedCategoriesConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { type CmsLookupCategory, CmsIcon } from "../shared"

interface Props {
  value: FeaturedCategoriesConfig
  categories: CmsLookupCategory[]
}

export function FeaturedCategoriesPreview({ value, categories }: Props) {
  const bySlug = new Map(categories.map((c) => [c.slug, c]))
  const items = value.items
    .filter((i) => i.isActive && bySlug.has(i.categorySlug))
    .sort((a, b) => a.sortOrder - b.sortOrder)

  return (
    <div className="p-3 rounded-xl flex flex-col gap-3" style={{ backgroundColor: "#F8FAFC" }}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold" style={{ color: "#0F172A" }}>
          {value.heading}
        </p>
        <span className="text-[10px] font-semibold" style={{ color: "#014EA2" }}>
          {value.ctaLabel} &rarr;
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {items.map((item) => {
          const cat = bySlug.get(item.categorySlug)!
          return (
            <div key={item.id} className="bg-white rounded-lg p-2.5 text-center flex flex-col items-center gap-1" style={{ border: "1px solid #E2E8F0" }}>
              <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: "#E8F2FC", color: "#014EA2" }}>
                <CmsIcon name={cat.iconName} className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-bold leading-tight" style={{ color: "#0F172A" }}>
                {item.labelOverride ?? cat.name}
              </span>
              <span className="text-[9px] font-medium" style={{ color: "#048987" }}>
                {cat.skuCount} Produk &bull; {cat.variantCount} Varian
              </span>
            </div>
          )
        })}
      </div>
      {items.length === 0 ? (
        <p className="text-[11px] text-center py-4" style={{ color: "#64748B" }}>
          Belum ada kategori aktif.
        </p>
      ) : null}
    </div>
  )
}

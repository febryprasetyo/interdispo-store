import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { Category, FeaturedCategoriesMeta } from "@/lib/api/types"
import { isSafeHref, resolveCmsIcon } from "@/lib/cms/icon-map"

export interface CategoryCirclesProps {
  categories: Category[]
  meta?: FeaturedCategoriesMeta
}

const DEFAULT_META: FeaturedCategoriesMeta = {
  heading: "Kategori Produk Resmi Interdispo",
  ctaLabel: "Lihat Semua Katalog",
  ctaHref: "/katalog",
}

export function CategoryCircles({ categories, meta = DEFAULT_META }: CategoryCirclesProps) {
  if (categories.length === 0) return null

  return (
    <section aria-labelledby="kategori-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id="kategori-heading" className="text-lg font-bold text-[#0F172A]">
          {meta.heading}
        </h2>
        {meta.ctaLabel && isSafeHref(meta.ctaHref) ? (
        <Link
          href={meta.ctaHref}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#014EA2] hover:text-[#01244D] transition-colors shrink-0"
        >
          <span>{meta.ctaLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
        ) : null}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {categories.map((cat) => {
          const Icon = resolveCmsIcon(cat.iconName)
          return (
            <Link
              key={cat.id}
              href={`/katalog?kategori=${cat.slug}`}
              className="group bg-white border border-[#E2E8F0] hover:border-[#014EA2] rounded-xl p-4 text-center space-y-1.5 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2]"
            >
              <div
                className="w-10 h-10 mx-auto rounded-full bg-[#E8F2FC] text-[var(--cat-accent)] group-hover:bg-[#014EA2] group-hover:text-white flex items-center justify-center transition-colors"
                style={{ "--cat-accent": cat.accentColor || "#014EA2" } as React.CSSProperties}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="text-xs font-bold text-[#0F172A] group-hover:text-[#014EA2] transition-colors">
                {cat.name}
              </div>
              <div className="text-[11px] font-medium text-[#048987]">
                {cat.skuCount} Produk &bull; {cat.variantCount} Varian
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

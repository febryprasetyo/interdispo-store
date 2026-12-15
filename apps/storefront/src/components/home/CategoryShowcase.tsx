import Image from "next/image"
import Link from "next/link"
import type { Product } from "@/lib/data/types"
import { ProductCard } from "@/components/product/ProductCard"
import { canOptimizeImage } from "@/lib/media/image-optimization"
import { categoryHref, legacyCatalogRedirect } from "@/lib/seo/category-href"

export interface CategoryShowcaseProps {
  sectionTitle: string
  kiker: string
  bannerTitle: string
  bannerImage: string
  categorySlug: string
  products: Product[]
  variant: "blue" | "teal" | "navy"
  /** Optional CMS color overrides (hex); unset = variant defaults. */
  kikerColor?: string | null
  titleColor?: string | null
  buttonBgColor?: string | null
  buttonTextColor?: string | null
  /** Banner button text; unset = "LIHAT PRODUK". */
  ctaLabel?: string | null
  /** Link for "Lihat Semua" + banner button; unset = category catalog link. */
  filterUrl?: string | null
}

/**
 * Accepts only relative catalog links from the CMS (defense in depth); legacy
 * catalog links with a `kategori` query param are rewritten to the clean category URL.
 */
function safeCatalogHref(filterUrl: string | null | undefined, categorySlug: string): string {
  const url = filterUrl?.trim()
  if (url && /^\/katalog(?:[?#][^\s]*)?$/.test(url)) {
    const query = url.match(/^\/katalog\?([^#]*)/)?.[1]
    const legacy = query ? legacyCatalogRedirect(Object.fromEntries(new URLSearchParams(query))) : null
    return legacy ?? url
  }
  return categoryHref(categorySlug)
}

const BANNER_STYLES = {
  blue: {
    border: "border-transparent",
    titleColor: "text-white",
    subColor: "text-white/95",
    btnClass: "bg-white hover:bg-slate-50 text-[#048987]",
  },
  teal: {
    border: "border-[#E2E8F0]",
    titleColor: "text-[#014EA2]",
    subColor: "text-[#0F172A]",
    btnClass: "bg-[#014EA2] hover:bg-[#01346E] text-white",
  },
  navy: {
    border: "border-transparent",
    titleColor: "text-white",
    subColor: "text-white/95",
    btnClass: "bg-white hover:bg-slate-50 text-[#014EA2]",
  },
}

export function CategoryShowcase({
  sectionTitle,
  kiker,
  bannerTitle,
  bannerImage,
  categorySlug,
  products,
  variant,
  kikerColor,
  titleColor,
  buttonBgColor,
  buttonTextColor,
  ctaLabel,
  filterUrl,
}: CategoryShowcaseProps) {
  const st = BANNER_STYLES[variant]
  const href = safeCatalogHref(filterUrl, categorySlug)
  const buttonLabel = ctaLabel?.trim() || "LIHAT PRODUK"
  const showcaseProducts = products.slice(0, 4)

  if (showcaseProducts.length === 0) return null

  return (
    <section aria-label={sectionTitle} className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-bold text-[#0F172A]">{sectionTitle}</h2>
        <Link
          href={href}
          className="text-xs font-semibold text-[#014EA2] hover:text-[#01244D] transition-colors"
        >
          Lihat Semua →
        </Link>
      </div>

      <div className="flex flex-col lg:flex-row gap-3.5 items-stretch">
        {/* Studio Image Banner (404x232 on desktop) */}
        <div
          className={`w-full lg:w-[404px] h-[232px] shrink-0 relative rounded-2xl overflow-hidden border ${st.border}`}
        >
          <Image
            src={bannerImage}
            alt={sectionTitle}
            fill
            unoptimized={!canOptimizeImage(bannerImage)}
            sizes="(max-width: 1024px) 100vw, 404px"
            className="object-cover object-right"
          />
          <div className="relative z-10 h-full px-6 py-6 flex items-center">
            <div className="flex flex-col items-start gap-3.5 max-w-[54%]">
              <div>
                <div className={`text-[15px] font-medium leading-tight ${kikerColor ? "" : st.subColor}`}
                  style={kikerColor ? { color: kikerColor } : undefined}>
                  {kiker}
                </div>
                <h3
                  className={`text-[23px] font-extrabold leading-tight tracking-tight mt-0.5 ${titleColor ? "" : st.titleColor}`}
                  style={titleColor ? { color: titleColor } : undefined}
                >
                  {bannerTitle}
                </h3>
              </div>
              <Link
                href={href}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full ${
                  buttonBgColor || buttonTextColor ? "hover:opacity-90" : st.btnClass
                } text-[11px] font-extrabold tracking-wide uppercase shadow-sm cursor-pointer transition`}
                style={
                  buttonBgColor || buttonTextColor
                    ? { backgroundColor: buttonBgColor ?? "#FFFFFF", color: buttonTextColor ?? "#014EA2" }
                    : undefined
                }
              >
                {buttonLabel}
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Compact Product Cards */}
        <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
          {showcaseProducts.map((product) => (
            <ProductCard key={product.id} product={product} compact />
          ))}
        </div>
      </div>
    </section>
  )
}

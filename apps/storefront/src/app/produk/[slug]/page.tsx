import { Fragment } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { storefrontServerApi } from "@/lib/api/server"
import { ProductGallery } from "@/components/product/ProductGallery"
import { ProductPurchaseBox } from "@/components/product/ProductPurchaseBox"
import { ProductAttributes } from "@/components/product/ProductAttributes"
import { ProductCard } from "@/components/product/ProductCard"
import type { BreadcrumbItem } from "@/components/ui"
import { JsonLd } from "@/components/seo/JsonLd"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { toMetaDescription } from "@/lib/seo/meta-description"
import { productJsonLd } from "@/lib/seo/jsonld/product"
import { breadcrumbJsonLd } from "@/lib/seo/jsonld/content"
import { getSeoShell } from "@/lib/seo/page-data"
import { categoryHref } from "@/lib/seo/category-href"

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>
}

// Price, stock and availability must be real-time; new products are reachable immediately.
export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  const data = await storefrontServerApi.getProductBySlug(slug)

  if (!data) {
    return {
      title: "Produk Tidak Ditemukan",
      robots: { index: false },
    }
  }

  const { product } = data
  const { branding } = await getSeoShell()

  const seoTitle = product.seoTitle?.trim()
  const seoDescription = product.seoDescription?.trim()

  return buildPageMetadata({
    title: seoTitle || product.title,
    path: `/produk/${slug}`,
    images: product.images.slice(0, 4),
    siteName: branding.storeName,
    fallbackImage: branding.logoUrl || undefined,
    description:
      seoDescription ||
      toMetaDescription(
        [
          `${product.shortName} (${product.metadata.kemasan_unit})`,
          product.metadata.nie_akd_akl,
          product.description,
        ]
          .filter(Boolean)
          .join(" — ")
      ),
  })
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params
  const data = await storefrontServerApi.getProductBySlug(slug)

  if (!data) {
    notFound()
  }

  const { product, related: relatedProducts } = data
  const { branding } = await getSeoShell()
  const allSameCategory =
    relatedProducts.length > 0 &&
    relatedProducts.every((item) => item.categorySlug === product.categorySlug)
  const hasSameCategory = relatedProducts.some(
    (item) => item.categorySlug === product.categorySlug
  )

  const productCategoryHref = categoryHref(product.categorySlug)
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Beranda", href: "/" },
    { label: "Katalog", href: "/katalog" },
    {
      label: product.categoryName,
      href: productCategoryHref,
    },
    { label: product.shortName },
  ]

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-28 lg:pb-16">
      <JsonLd
        data={[
          productJsonLd(product, branding.storeName),
          breadcrumbJsonLd(breadcrumbItems),
        ].filter((item): item is NonNullable<typeof item> => item !== null)}
      />
      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center flex-wrap gap-1.5 text-xs font-medium text-slate-600"
          >
            {breadcrumbItems.map((item, index) => (
              <Fragment key={index}>
                {index > 0 && (
                  <ChevronRight
                    className="w-3.5 h-3.5 text-slate-400 shrink-0"
                    aria-hidden="true"
                  />
                )}
                {item.href ? (
                  <Link href={item.href} className="hover:text-[#014EA2] transition-colors">
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-[#01244D] font-semibold truncate max-w-[220px] sm:max-w-md">
                    {item.label}
                  </span>
                )}
              </Fragment>
            ))}
          </nav>
        </div>
      </div>

      {/* Main PDP Content */}
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* Top 2-Column Section: Gallery + Purchase Box */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-5">
            <ProductGallery product={product} />
          </div>
          <div className="lg:col-span-7">
            <ProductPurchaseBox product={product} />
          </div>
        </section>

        {/* Medical Specs, Description, Storage & Unboxing Tabs */}
        <section aria-label="Spesifikasi dan Detail Klinis">
          <ProductAttributes product={product} />
        </section>

        {/* Related Products (same category first, backfilled with popular products) */}
        {relatedProducts.length > 0 && (
          <section aria-labelledby="related-products-heading" className="pt-4">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2
                  id="related-products-heading"
                  className="text-lg sm:text-xl font-bold text-[#01244D]"
                >
                  {allSameCategory
                    ? `Produk Terkait di ${product.categoryName}`
                    : "Produk Terkait Lainnya"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  {allSameCategory
                    ? "Produk lain dari kategori yang sama."
                    : "Rekomendasi produk medis pilihan untuk Anda."}
                </p>
              </div>
              <Link
                href={hasSameCategory ? productCategoryHref : "/katalog"}
                className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 text-xs sm:text-sm font-bold text-[#014EA2] hover:text-[#01244D] shrink-0"
              >
                <span>Lihat Semua</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {relatedProducts.map((relProduct) => (
                <ProductCard key={relProduct.id} product={relProduct} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

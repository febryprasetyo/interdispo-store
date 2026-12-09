import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CatalogClient } from "@/components/catalog/CatalogClient"
import { CatalogPageSkeleton } from "@/components/catalog/CatalogPageSkeleton"
import { JsonLd } from "@/components/seo/JsonLd"
import { FAILED_CATALOG_ROBOTS, getCatalogProducts } from "@/lib/catalog/catalog-products"
import { categoryHref, toUrlSearchParams } from "@/lib/seo/category-href"
import { breadcrumbJsonLd } from "@/lib/seo/jsonld/content"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSeoShell, getShellBootstrap } from "@/lib/seo/page-data"

interface CategoryPageProps {
  params: Promise<{ kategori: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function findCategory(slug: string) {
  const [, categories] = await getShellBootstrap()
  return { categories, category: categories.find((c) => c.slug === slug) }
}

export async function generateMetadata({ params, searchParams }: CategoryPageProps): Promise<Metadata> {
  const [{ kategori }, sp] = await Promise.all([params, searchParams])
  const [{ category }, { branding }] = await Promise.all([findCategory(kategori), getSeoShell()])
  if (!category) {
    return { title: "Kategori Tidak Ditemukan", robots: { index: false, follow: false } }
  }
  const { failed } = await getCatalogProducts(toUrlSearchParams(sp), category.slug)
  const metadata = buildPageMetadata({
    title: category.seoTitle?.trim() || `${category.name} — Alat Kesehatan`,
    description: category.seoDescription?.trim() || category.description || undefined,
    path: categoryHref(category.slug),
    siteName: branding.storeName,
    fallbackImage: branding.logoUrl || undefined,
  })
  return failed ? { ...metadata, robots: FAILED_CATALOG_ROBOTS } : metadata
}

export default async function KatalogCategoryPage({ params, searchParams }: CategoryPageProps) {
  const [{ kategori }, sp] = await Promise.all([params, searchParams])
  const { categories, category } = await findCategory(kategori)
  if (!category) notFound()

  const { products } = await getCatalogProducts(toUrlSearchParams(sp), category.slug)
  const crumbs = [
    { label: "Beranda", href: "/" },
    { label: "Katalog", href: "/katalog" },
    { label: category.name },
  ]

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Suspense fallback={<CatalogPageSkeleton />}>
        <CatalogClient
          categorySlug={category.slug}
          initialCategories={categories}
          initialProducts={products}
        />
      </Suspense>
    </>
  )
}

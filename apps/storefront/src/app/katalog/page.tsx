import { Suspense } from "react"
import type { Metadata } from "next"
import { permanentRedirect } from "next/navigation"
import { CatalogClient } from "@/components/catalog/CatalogClient"
import { CatalogPageSkeleton } from "@/components/catalog/CatalogPageSkeleton"
import { FAILED_CATALOG_ROBOTS, getCatalogProducts } from "@/lib/catalog/catalog-products"
import { legacyCatalogRedirect, toUrlSearchParams } from "@/lib/seo/category-href"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSeoShell, getShellBootstrap } from "@/lib/seo/page-data"

interface KatalogPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ searchParams }: KatalogPageProps): Promise<Metadata> {
  const [{ branding }, sp] = await Promise.all([getSeoShell(), searchParams])
  const { failed } = await getCatalogProducts(toUrlSearchParams(sp))
  const metadata = buildPageMetadata({
    title: "Katalog Produk Medis",
    description:
      branding.defaultSeoDescription ||
      "Katalog produk medis dan alat kesehatan resmi dengan izin edar Kemenkes RI di Interdispo.",
    path: "/katalog",
    siteName: branding.storeName,
    fallbackImage: branding.logoUrl || undefined,
  })
  return failed ? { ...metadata, robots: FAILED_CATALOG_ROBOTS } : metadata
}

export default async function KatalogPage({ searchParams }: KatalogPageProps) {
  const sp = await searchParams
  const legacyTarget = legacyCatalogRedirect(sp)
  if (legacyTarget) permanentRedirect(legacyTarget)

  const [[, categories], { products }] = await Promise.all([
    getShellBootstrap(),
    getCatalogProducts(toUrlSearchParams(sp)),
  ])

  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <CatalogClient initialCategories={categories} initialProducts={products} />
    </Suspense>
  )
}

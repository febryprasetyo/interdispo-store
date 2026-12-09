import { Suspense } from "react"
import type { Metadata } from "next"
import { permanentRedirect } from "next/navigation"
import { CatalogClient } from "@/components/catalog/CatalogClient"
import { CatalogPageSkeleton } from "@/components/catalog/CatalogPageSkeleton"
import { getCatalogProducts } from "@/lib/catalog/catalog-products"
import { legacyCatalogRedirect, toUrlSearchParams } from "@/lib/seo/category-href"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSeoShell, getShellBootstrap } from "@/lib/seo/page-data"

interface KatalogPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSeoShell()
  return buildPageMetadata({
    title: "Katalog Produk Medis",
    description: branding.defaultSeoDescription || undefined,
    path: "/katalog",
    siteName: branding.storeName,
    fallbackImage: branding.logoUrl || undefined,
  })
}

export default async function KatalogPage({ searchParams }: KatalogPageProps) {
  const sp = await searchParams
  const legacyTarget = legacyCatalogRedirect(sp)
  if (legacyTarget) permanentRedirect(legacyTarget)

  const [[, categories], products] = await Promise.all([
    getShellBootstrap(),
    getCatalogProducts(toUrlSearchParams(sp)),
  ])

  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <CatalogClient initialCategories={categories} initialProducts={products} />
    </Suspense>
  )
}

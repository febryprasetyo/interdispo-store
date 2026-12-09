import { Suspense } from "react"
import { CatalogClient } from "@/components/catalog/CatalogClient"
import { CatalogPageSkeleton } from "@/components/catalog/CatalogPageSkeleton"

// SEO memakai default dari CMS Brand (root layout).

export default function KatalogPage() {
  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <CatalogClient />
    </Suspense>
  )
}

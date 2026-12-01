import { NextRequest, NextResponse } from "next/server"
import { mockGetProducts } from "@/lib/api/mock-service"
import type { ProductQueryOptions } from "@/lib/api/types"

const VALID_SORTS = new Set<NonNullable<ProductQueryOptions["sort"]>>([
  "popular",
  "price-asc",
  "price-desc",
  "discount",
])

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  const categorySlug =
    searchParams.get("categorySlug") ?? searchParams.get("kategori") ?? undefined
  const search = searchParams.get("search") ?? searchParams.get("q") ?? undefined
  const akdOnly = searchParams.get("akdOnly") === "true"
  const inStockOnly = searchParams.get("inStockOnly") === "true"
  const rawSort = searchParams.get("sort") ?? undefined
  const sort =
    rawSort && VALID_SORTS.has(rawSort as NonNullable<ProductQueryOptions["sort"]>)
      ? (rawSort as ProductQueryOptions["sort"])
      : undefined
  const rawLimit = searchParams.get("limit")
  const parsedLimit = rawLimit ? Number.parseInt(rawLimit, 10) : undefined
  const limit =
    typeof parsedLimit === "number" && Number.isFinite(parsedLimit) && parsedLimit > 0
      ? parsedLimit
      : undefined

  const result = mockGetProducts({
    categorySlug,
    search,
    akdOnly,
    inStockOnly,
    sort,
    limit,
  })

  return NextResponse.json(result)
}

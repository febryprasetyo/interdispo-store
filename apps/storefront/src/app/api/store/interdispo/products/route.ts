import { NextResponse, type NextRequest } from "next/server"
import { parseProductSearchParams } from "@/lib/api/product-query"
import { storefrontServerApi } from "@/lib/api/server"

export const dynamic = "force-dynamic"

/** Proxies the live catalog from the Medusa backend (mock fallback), forwarding all filters. */
export async function GET(request: NextRequest) {
  const opts = parseProductSearchParams(request.nextUrl.searchParams)
  return NextResponse.json(await storefrontServerApi.getProducts(opts))
}

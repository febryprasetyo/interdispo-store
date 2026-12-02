import { NextResponse, type NextRequest } from "next/server"
import { storefrontServerApi } from "@/lib/api/server"

export const dynamic = "force-dynamic"

export async function GET(_request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params
  const result = await storefrontServerApi.getProductBySlug(decodeURIComponent(slug))
  if (!result) {
    return NextResponse.json({ code: "PRODUCT_NOT_FOUND", error: `Produk dengan slug "${slug}" tidak ditemukan.` }, { status: 404 })
  }
  return NextResponse.json(result)
}

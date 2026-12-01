import { NextRequest, NextResponse } from "next/server"
import { mockGetProductBySlug } from "@/lib/api/mock-service"

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params
  const result = mockGetProductBySlug(decodeURIComponent(slug))

  if (!result) {
    return NextResponse.json(
      { error: `Produk dengan slug "${slug}" tidak ditemukan.` },
      { status: 404 }
    )
  }

  return NextResponse.json(result)
}

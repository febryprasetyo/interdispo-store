import { NextResponse } from "next/server"
import { storefrontServerApi } from "@/lib/api/server"

export const dynamic = "force-dynamic"

/** Proxies published static page by slug, forwarding 404 when draft or missing. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await storefrontServerApi.getStaticPageBySlug(slug)
  if (!page) {
    return NextResponse.json(
      { type: "not_found", code: "STATIC_PAGE_NOT_FOUND", message: "Halaman tidak ditemukan." },
      { status: 404 }
    )
  }
  return NextResponse.json({ page }, {
    headers: { "Cache-Control": "no-store" },
  })
}

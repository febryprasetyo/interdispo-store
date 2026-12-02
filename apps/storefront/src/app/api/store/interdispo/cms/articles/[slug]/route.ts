import { NextResponse } from "next/server"
import { storefrontServerApi } from "@/lib/api/server"

export const dynamic = "force-dynamic"

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const detail = await storefrontServerApi.getCmsArticleBySlug(slug)
  if (!detail) {
    return NextResponse.json({ message: "Artikel tidak ditemukan." }, { status: 404 })
  }
  return NextResponse.json(detail)
}

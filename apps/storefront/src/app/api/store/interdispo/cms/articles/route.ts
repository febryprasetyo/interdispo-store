import { NextResponse, type NextRequest } from "next/server"
import { storefrontServerApi } from "@/lib/api/server"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const tag = req.nextUrl.searchParams.get("tag") ?? undefined
  const q = req.nextUrl.searchParams.get("q") ?? undefined
  return NextResponse.json(await storefrontServerApi.getCmsArticles({ tag, q }))
}

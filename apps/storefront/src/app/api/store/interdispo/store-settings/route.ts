import { NextResponse } from "next/server"
import { storefrontServerApi } from "@/lib/api/server"

export const dynamic = "force-dynamic"

/** Proxies public store settings (business rules, policies, edukasi settings) with mock fallback. */
export async function GET() {
  const payload = await storefrontServerApi.getStoreSettings()
  return NextResponse.json(payload, {
    headers: { "Cache-Control": "no-store" },
  })
}

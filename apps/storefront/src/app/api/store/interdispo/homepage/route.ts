import { NextResponse } from "next/server"
import { storefrontServerApi } from "@/lib/api/server"

export const dynamic = "force-dynamic"

/** Proxies the CMS homepage from the Medusa backend, falling back to local mocks. */
export async function GET() {
  return NextResponse.json(await storefrontServerApi.getHomepage())
}

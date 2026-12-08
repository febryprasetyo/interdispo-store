import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

/** GET /api/health — storefront process liveness for uptime monitors (no backend call). */
export function GET() {
  return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } })
}

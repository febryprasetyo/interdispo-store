import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../../../auth/_session"

export const dynamic = "force-dynamic"

function toPageNumber(value: string | null, fallback: number, max: number): number {
  const n = Math.round(Number(value))
  return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : fallback
}

// GET /api/store/interdispo/account/points/history?limit=&offset=
export async function GET(req: NextRequest) {
  const limit = toPageNumber(req.nextUrl.searchParams.get("limit"), 20, 50)
  const offset = toPageNumber(req.nextUrl.searchParams.get("offset"), 0, 100_000)
  return proxyAccountRequest(
    req,
    `/store/interdispo/account/points/history?limit=${limit}&offset=${offset}`,
    { method: "GET" }
  )
}

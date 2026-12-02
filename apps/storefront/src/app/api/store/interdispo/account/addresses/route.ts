import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../../auth/_session"

export const dynamic = "force-dynamic"

// GET /api/store/interdispo/account/addresses
export async function GET(req: NextRequest) {
  return proxyAccountRequest(req, "/store/interdispo/account/addresses", {
    method: "GET",
  })
}

// POST /api/store/interdispo/account/addresses
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  return proxyAccountRequest(req, "/store/interdispo/account/addresses", {
    method: "POST",
    body,
  })
}

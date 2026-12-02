import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../../auth/_session"

export const dynamic = "force-dynamic"

// GET /api/store/interdispo/account/profile
export async function GET(req: NextRequest) {
  return proxyAccountRequest(req, "/store/interdispo/account/profile", {
    method: "GET",
  })
}

// PATCH /api/store/interdispo/account/profile
export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  return proxyAccountRequest(req, "/store/interdispo/account/profile", {
    method: "PATCH",
    body,
  })
}

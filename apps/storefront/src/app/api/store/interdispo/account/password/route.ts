import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../../auth/_session"

export const dynamic = "force-dynamic"

// POST /api/store/interdispo/account/password
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  return proxyAccountRequest(req, "/store/interdispo/account/password", {
    method: "POST",
    body,
  })
}

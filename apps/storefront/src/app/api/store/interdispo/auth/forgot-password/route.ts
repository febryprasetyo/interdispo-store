import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../_session"

export const dynamic = "force-dynamic"

// POST /api/store/interdispo/auth/forgot-password
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  return proxyAccountRequest(req, "/store/interdispo/auth/forgot-password", {
    method: "POST",
    body,
    requireAuth: false,
  })
}

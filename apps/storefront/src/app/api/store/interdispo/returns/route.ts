import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../auth/_session"

export const dynamic = "force-dynamic"

// POST /api/store/interdispo/returns
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  return proxyAccountRequest(req, "/store/interdispo/returns", {
    method: "POST",
    body,
    requireAuth: false,
  })
}

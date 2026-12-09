import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../../auth/_session"

export const dynamic = "force-dynamic"

// GET /api/store/interdispo/account/cart — saved cart of the logged-in customer
export async function GET(req: NextRequest) {
  return proxyAccountRequest(req, "/store/interdispo/account/cart", { method: "GET" })
}

// PUT /api/store/interdispo/account/cart — replaces the saved cart
export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  return proxyAccountRequest(req, "/store/interdispo/account/cart", { method: "PUT", body })
}

import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../../auth/_session"

export const dynamic = "force-dynamic"

// GET /api/store/interdispo/account/returns
export async function GET(req: NextRequest) {
  return proxyAccountRequest(req, "/store/interdispo/account/returns", {
    method: "GET",
  })
}

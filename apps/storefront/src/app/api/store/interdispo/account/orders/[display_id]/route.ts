import { NextRequest } from "next/server"
import { proxyAccountRequest } from "../../../auth/_session"

export const dynamic = "force-dynamic"

// GET /api/store/interdispo/account/orders/[display_id]
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ display_id: string }> }
) {
  const { display_id } = await context.params
  const decoded = encodeURIComponent(decodeURIComponent(display_id))
  return proxyAccountRequest(req, `/store/interdispo/account/orders/${decoded}`, {
    method: "GET",
  })
}

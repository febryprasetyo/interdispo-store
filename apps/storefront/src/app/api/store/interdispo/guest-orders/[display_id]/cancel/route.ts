import { NextRequest } from "next/server"
import { forwardGuestOrderRequest } from "../_proxy"

export const dynamic = "force-dynamic"

// POST /api/store/interdispo/guest-orders/[display_id]/cancel — "Batalkan & Kembalikan Cart"
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ display_id: string }> }
) {
  const body = (await req.json().catch(() => ({}))) as { token?: unknown }
  const { display_id } = await context.params
  const decodedId = encodeURIComponent(decodeURIComponent(display_id))
  const token = typeof body.token === "string" && body.token ? body.token : ""

  return forwardGuestOrderRequest(req, `/store/interdispo/guest-orders/${decodedId}/cancel`, {
    method: "POST",
    body: token ? { token } : {},
  })
}

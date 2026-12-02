import { NextRequest } from "next/server"
import { forwardGuestOrderRequest } from "./_proxy"

export const dynamic = "force-dynamic"

// GET /api/store/interdispo/guest-orders/[display_id]
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ display_id: string }> }
) {
  const { display_id } = await context.params
  const decodedId = encodeURIComponent(decodeURIComponent(display_id))
  const token = req.nextUrl.searchParams.get("token")
  const qs = token ? `?token=${encodeURIComponent(token)}` : ""

  return forwardGuestOrderRequest(
    req,
    `/store/interdispo/guest-orders/${decodedId}${qs}`,
    { method: "GET" }
  )
}

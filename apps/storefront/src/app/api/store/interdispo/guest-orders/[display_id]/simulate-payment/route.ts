import { NextRequest, NextResponse } from "next/server"
import { forwardGuestOrderRequest } from "../_proxy"

export const dynamic = "force-dynamic"

const VALID_ACTIONS = new Set(["settlement", "expire", "cancel"])

// POST /api/store/interdispo/guest-orders/[display_id]/simulate-payment
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ display_id: string }> }
) {
  let body: { action?: unknown; token?: unknown }
  try {
    body = (await req.json()) as { action?: unknown; token?: unknown }
  } catch {
    return NextResponse.json(
      { error: "Format request simulasi pembayaran tidak valid." },
      { status: 400 }
    )
  }

  if (typeof body.action !== "string" || !VALID_ACTIONS.has(body.action)) {
    return NextResponse.json(
      { error: "Aksi simulasi harus berupa settlement, expire, atau cancel." },
      { status: 400 }
    )
  }

  const { display_id } = await context.params
  const decodedId = encodeURIComponent(decodeURIComponent(display_id))

  return forwardGuestOrderRequest(
    req,
    `/store/interdispo/guest-orders/${decodedId}/simulate-payment`,
    {
      method: "POST",
      body: {
        action: body.action,
        ...(typeof body.token === "string" && body.token
          ? { token: body.token }
          : {}),
      },
    }
  )
}

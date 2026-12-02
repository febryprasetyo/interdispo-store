import { NextRequest, NextResponse } from "next/server"
import type { PaymentChannel } from "@/lib/api/types"
import { forwardGuestOrderRequest } from "../_proxy"

export const dynamic = "force-dynamic"

const VALID_CHANNELS = new Set<PaymentChannel>([
  "qris",
  "va_bca",
  "va_mandiri",
  "va_bni",
  "va_bri",
  "va_permata",
  "va_cimb",
  "va_bsi",
  "va_danamon",
  "va_seabank",
  "va_saqu",
  "va_other",
  "gopay",
  "shopeepay",
  "cc",
])

// POST /api/store/interdispo/guest-orders/[display_id]/charge
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ display_id: string }> }
) {
  let body: { channel?: unknown; token?: unknown; guestToken?: unknown }
  try {
    body = (await req.json()) as { channel?: unknown; token?: unknown; guestToken?: unknown }
  } catch {
    return NextResponse.json(
      { error: "Format request pembayaran tidak valid." },
      { status: 400 }
    )
  }

  if (
    typeof body.channel !== "string" ||
    !VALID_CHANNELS.has(body.channel as PaymentChannel)
  ) {
    return NextResponse.json(
      { error: "Metode pembayaran tidak valid." },
      { status: 400 }
    )
  }

  const { display_id } = await context.params
  const decodedId = encodeURIComponent(decodeURIComponent(display_id))

  const resolvedToken =
    typeof body.token === "string" && body.token
      ? body.token
      : typeof body.guestToken === "string" && body.guestToken
        ? body.guestToken
        : ""

  return forwardGuestOrderRequest(
    req,
    `/store/interdispo/guest-orders/${decodedId}/charge`,
    {
      method: "POST",
      body: {
        channel: body.channel,
        ...(resolvedToken ? { token: resolvedToken } : {}),
      },
    }
  )
}

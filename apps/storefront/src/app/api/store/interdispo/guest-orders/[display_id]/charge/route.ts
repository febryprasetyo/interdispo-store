import { NextRequest, NextResponse } from "next/server"
import { mockChargePayment } from "@/lib/api/mock-service"
import type { ChargePaymentPayload, PaymentChannel } from "@/lib/api/types"

const VALID_CHANNELS = new Set<PaymentChannel>([
  "qris",
  "va_bca",
  "va_mandiri",
  "va_bni",
  "va_bri",
  "va_permata",
  "gopay",
  "shopeepay",
  "cc",
])

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ display_id: string }> }
) {
  try {
    const { display_id } = await context.params
    const body = (await request.json()) as Partial<ChargePaymentPayload>

    if (!body.channel || !VALID_CHANNELS.has(body.channel)) {
      return NextResponse.json(
        { error: "Metode pembayaran tidak valid." },
        { status: 400 }
      )
    }

    const response = mockChargePayment(decodeURIComponent(display_id), {
      channel: body.channel,
      gross_amount:
        typeof body.gross_amount === "number" ? body.gross_amount : 0,
      attempt_no:
        typeof body.attempt_no === "number" && body.attempt_no >= 1
          ? body.attempt_no
          : 1,
    })

    return NextResponse.json(response)
  } catch {
    return NextResponse.json(
      { error: "Format request pembayaran tidak valid." },
      { status: 400 }
    )
  }
}

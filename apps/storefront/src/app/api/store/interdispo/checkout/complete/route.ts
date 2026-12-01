import { NextRequest, NextResponse } from "next/server"
import { mockCompleteCheckout } from "@/lib/api/mock-service"
import type { CheckoutCompletePayload } from "@/lib/api/types"

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<CheckoutCompletePayload>

    if (!body.cart_id || typeof body.cart_id !== "string") {
      return NextResponse.json(
        { error: "Parameter cart_id wajib diisi." },
        { status: 400 }
      )
    }

    if (body.accepted_terms !== true) {
      return NextResponse.json(
        { error: "Anda wajib menyetujui syarat & kebijakan video unboxing paket." },
        { status: 400 }
      )
    }

    const response = mockCompleteCheckout({
      cart_id: body.cart_id,
      shipping_insurance: Boolean(body.shipping_insurance),
      accepted_terms: true,
      subtotal: typeof body.subtotal === "number" ? body.subtotal : 0,
      shipping_fee: typeof body.shipping_fee === "number" ? body.shipping_fee : 0,
      insurance_fee:
        typeof body.insurance_fee === "number" ? body.insurance_fee : 0,
    })

    return NextResponse.json(response, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: "Format request checkout tidak valid." },
      { status: 400 }
    )
  }
}

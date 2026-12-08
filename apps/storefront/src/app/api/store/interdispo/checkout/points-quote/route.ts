import { NextRequest, NextResponse } from "next/server"
import { forwardBackendJson } from "../../shipping/_proxy"

// POST /api/store/interdispo/checkout/points-quote — Poin Dispo usable on the cart (session-aware).
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: "Format request tidak valid." }, { status: 400 })
  }
  return forwardBackendJson(request, "/store/interdispo/checkout/points-quote", {
    method: "POST",
    body: { items: body.items, promoCode: body.promoCode },
    fallbackError: "Gagal menghitung poin.",
  })
}

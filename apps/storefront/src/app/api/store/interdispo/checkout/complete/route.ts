import { NextRequest, NextResponse } from "next/server"
import { forwardBackendJson } from "../../shipping/_proxy"

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json(
      { error: "Format request checkout tidak valid." },
      { status: 400 }
    )
  }

  const acceptedTerms = body.acceptedTerms ?? body.accepted_terms
  if (acceptedTerms !== true) {
    return NextResponse.json(
      { error: "Anda wajib menyetujui syarat & kebijakan video unboxing paket." },
      { status: 400 }
    )
  }

  return forwardBackendJson(request, "/store/interdispo/checkout/complete", {
    method: "POST",
    body,
    fallbackError: "Gagal memproses checkout pesanan.",
  })
}

import { NextRequest, NextResponse } from "next/server"
import { forwardBackendJson } from "../shipping/_proxy"

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json(
      { error: "Format request pelacakan pesanan tidak valid." },
      { status: 400 }
    )
  }

  if (!body.displayId || typeof body.displayId !== "string" || !body.displayId.trim()) {
    return NextResponse.json(
      { error: "Mohon masukkan Nomor Pesanan Anda." },
      { status: 400 }
    )
  }

  return forwardBackendJson(request, "/store/interdispo/track-order", {
    method: "POST",
    body,
    fallbackError: "Gagal menghubungi layanan pelacakan pesanan.",
  })
}

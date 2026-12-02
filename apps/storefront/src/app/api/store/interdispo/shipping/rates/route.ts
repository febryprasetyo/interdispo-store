import { NextRequest, NextResponse } from "next/server"
import { forwardBackendJson } from "../_proxy"

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json(
      { error: "Format request ongkir tidak valid." },
      { status: 400 }
    )
  }

  if (!body.areaId || typeof body.areaId !== "string") {
    return NextResponse.json(
      { error: "Parameter areaId wajib diisi." },
      { status: 400 }
    )
  }

  return forwardBackendJson(request, "/store/interdispo/shipping/rates", {
    method: "POST",
    body,
    fallbackError: "Gagal menghitung tarif ongkir dari layanan pengiriman.",
  })
}

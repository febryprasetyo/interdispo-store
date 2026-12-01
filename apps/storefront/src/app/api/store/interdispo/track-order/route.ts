import { NextRequest, NextResponse } from "next/server"
import { mockTrackOrder } from "@/lib/api/mock-service"
import type { TrackOrderPayload } from "@/lib/api/types"

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<TrackOrderPayload>

    if (!body.displayId || typeof body.displayId !== "string") {
      return NextResponse.json(
        { error: "Mohon masukkan Nomor Pesanan Anda." },
        { status: 400 }
      )
    }

    const order = mockTrackOrder({
      displayId: body.displayId,
      contact: typeof body.contact === "string" ? body.contact : undefined,
    })

    if (!order) {
      return NextResponse.json(
        { error: `Pesanan "${body.displayId}" tidak ditemukan.` },
        { status: 404 }
      )
    }

    return NextResponse.json({ order })
  } catch {
    return NextResponse.json(
      { error: "Format request pelacakan pesanan tidak valid." },
      { status: 400 }
    )
  }
}

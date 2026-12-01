import { NextRequest, NextResponse } from "next/server"
import { mockGetShippingRates } from "@/lib/api/mock-service"
import type { ShippingRatesPayload } from "@/lib/api/types"

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<ShippingRatesPayload>

    if (!body.areaId || typeof body.areaId !== "string") {
      return NextResponse.json(
        { error: "Parameter areaId wajib diisi." },
        { status: 400 }
      )
    }

    const rates = mockGetShippingRates({
      areaId: body.areaId,
      subtotal: typeof body.subtotal === "number" ? body.subtotal : 0,
      weightGrams:
        typeof body.weightGrams === "number" ? body.weightGrams : undefined,
    })

    return NextResponse.json({ rates })
  } catch {
    return NextResponse.json(
      { error: "Format request ongkir tidak valid." },
      { status: 400 }
    )
  }
}

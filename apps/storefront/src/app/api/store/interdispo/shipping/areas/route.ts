import { NextRequest, NextResponse } from "next/server"
import { mockSearchShippingAreas } from "@/lib/api/mock-service"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("q") ?? searchParams.get("query") ?? undefined
  const areas = mockSearchShippingAreas(query)
  return NextResponse.json({ areas })
}

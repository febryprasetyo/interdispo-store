import { NextResponse } from "next/server"
import { mockGetHomepage } from "@/lib/api/mock-service"

export async function GET() {
  const payload = mockGetHomepage()
  return NextResponse.json(payload)
}

import { NextResponse } from "next/server"
import { mockGetStoreConfig } from "@/lib/api/mock-service"

export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json(mockGetStoreConfig())
}

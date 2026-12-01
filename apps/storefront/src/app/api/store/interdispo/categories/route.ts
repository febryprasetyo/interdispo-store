import { NextResponse } from "next/server"
import { mockGetCategories } from "@/lib/api/mock-service"

export async function GET() {
  const categories = mockGetCategories()
  return NextResponse.json({ categories })
}

import { NextResponse } from "next/server"
import { storefrontServerApi } from "@/lib/api/server"

export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json({ categories: await storefrontServerApi.getCategories() })
}

import { NextResponse } from "next/server"
import { clearCustomerTokenCookie } from "../_session"

export const dynamic = "force-dynamic"

// POST /api/store/interdispo/auth/logout
export async function POST() {
  const response = NextResponse.json(
    { success: true },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  )
  clearCustomerTokenCookie(response)
  return response
}

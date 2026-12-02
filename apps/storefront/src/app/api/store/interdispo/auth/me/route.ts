import { NextRequest, NextResponse } from "next/server"
import { SERVER_BACKEND_URL } from "@/lib/api/config"
import {
  buildBackendHeaders,
  clearCustomerTokenCookie,
  getCustomerTokenFromRequest,
} from "../_session"

export const dynamic = "force-dynamic"

// GET /api/store/interdispo/auth/me
export async function GET(req: NextRequest) {
  const token = getCustomerTokenFromRequest(req)
  if (!token || !SERVER_BACKEND_URL) {
    return NextResponse.json(
      { customer: null },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  }

  try {
    const res = await fetch(
      `${SERVER_BACKEND_URL}/store/interdispo/account/profile`,
      {
        method: "GET",
        headers: buildBackendHeaders(token),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    )

    if (res.status === 401 || res.status === 403) {
      const response = NextResponse.json(
        { customer: null },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      )
      clearCustomerTokenCookie(response)
      return response
    }

    if (!res.ok) {
      return NextResponse.json(
        { customer: null },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      )
    }

    const data = (await res.json().catch(() => ({}))) as {
      profile?: unknown
      customer?: unknown
    }
    return NextResponse.json(
      { customer: data.profile ?? data.customer ?? data },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  } catch {
    return NextResponse.json(
      { customer: null },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  }
}

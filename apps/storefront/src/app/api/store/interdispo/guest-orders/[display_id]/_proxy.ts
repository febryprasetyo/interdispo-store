import { NextRequest, NextResponse } from "next/server"
import { MEDUSA_PUBLISHABLE_KEY, SERVER_BACKEND_URL } from "@/lib/api/config"
import { requestIdHeader } from "@/lib/api/request-id"

const PROXY_TIMEOUT_MS = 6000

export function buildForwardedHeaders(req: NextRequest): HeadersInit {
  const headers: Record<string, string> = {
    ...requestIdHeader(req),
    "Content-Type": "application/json",
  }
  if (MEDUSA_PUBLISHABLE_KEY) {
    headers["x-publishable-api-key"] = MEDUSA_PUBLISHABLE_KEY
  }
  const cookie = req.headers.get("cookie")
  if (cookie) {
    headers["cookie"] = cookie
  }
  const authorization = req.headers.get("authorization")
  if (authorization) {
    headers["authorization"] = authorization
  }
  const guestToken = req.headers.get("x-guest-token")
  if (guestToken) {
    headers["x-guest-token"] = guestToken
  }
  return headers
}

export async function forwardGuestOrderRequest(
  req: NextRequest,
  backendPath: string,
  options: { method: "GET" | "POST"; body?: Record<string, unknown>; guestToken?: string | null }
): Promise<NextResponse> {
  if (!SERVER_BACKEND_URL) {
    return NextResponse.json(
      { error: "Backend URL tidak terkonfigurasi." },
      { status: 502 }
    )
  }

  try {
    const res = await fetch(`${SERVER_BACKEND_URL}${backendPath}`, {
      method: options.method,
      // The guest token travels as a header, never in the backend URL: request paths (with query) are
      // written to the backend HTTP log, and the token unlocks the buyer's name, phone and address.
      headers: {
        ...buildForwardedHeaders(req),
        ...(options.guestToken ? { "x-guest-token": options.guestToken } : {}),
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const errObj = data as { message?: string; error?: string; code?: string }
      return NextResponse.json(
        {
          error:
            errObj.error ??
            errObj.message ??
            `Permintaan guest order gagal (${res.status}).`,
          ...(errObj.code ? { code: errObj.code } : {}),
        },
        { status: res.status >= 400 && res.status < 500 ? res.status : 502 }
      )
    }

    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    })
  } catch {
    return NextResponse.json(
      { error: "Gagal terhubung ke layanan pesanan backend." },
      { status: 502 }
    )
  }
}

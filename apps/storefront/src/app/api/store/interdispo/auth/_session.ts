import { NextRequest, NextResponse } from "next/server"
import { MEDUSA_PUBLISHABLE_KEY, SERVER_BACKEND_URL } from "@/lib/api/config"
import { requestIdHeader } from "@/lib/api/request-id"
import { clientIpHeaders } from "@/lib/api/client-ip"

export const CUSTOMER_TOKEN_COOKIE = "interdispo_customer_token"
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days
const PROXY_TIMEOUT_MS = 10000

export function setCustomerTokenCookie(res: NextResponse, token: string): void {
  res.cookies.set(CUSTOMER_TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  })
}

export function clearCustomerTokenCookie(res: NextResponse): void {
  res.cookies.set(CUSTOMER_TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  })
}

export function getCustomerTokenFromRequest(req: NextRequest): string | null {
  return req.cookies.get(CUSTOMER_TOKEN_COOKIE)?.value || null
}

export function buildBackendHeaders(
  token?: string | null,
  contentType: string | null = "application/json"
): Record<string, string> {
  const headers: Record<string, string> = {}
  if (contentType) {
    headers["Content-Type"] = contentType
  }
  if (MEDUSA_PUBLISHABLE_KEY) {
    headers["x-publishable-api-key"] = MEDUSA_PUBLISHABLE_KEY
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }
  return headers
}

export async function proxyAccountRequest(
  req: NextRequest,
  backendPath: string,
  options: {
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
    body?: unknown
    requireAuth?: boolean
  }
): Promise<NextResponse> {
  if (!SERVER_BACKEND_URL) {
    return NextResponse.json(
      { error: "Backend URL tidak terkonfigurasi." },
      { status: 502 }
    )
  }

  const token = getCustomerTokenFromRequest(req)
  if (options.requireAuth !== false && !token) {
    return NextResponse.json(
      { error: "Sesi login tidak ditemukan. Silakan masuk kembali." },
      { status: 401 }
    )
  }

  try {
    const res = await fetch(`${SERVER_BACKEND_URL}${backendPath}`, {
      method: options.method,
      headers: { ...buildBackendHeaders(token), ...requestIdHeader(req), ...clientIpHeaders(req) },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const errObj = data as { message?: string; error?: string; code?: string }
      const response = NextResponse.json(
        {
          error:
            errObj.error ??
            errObj.message ??
            `Permintaan akun gagal (${res.status}).`,
          ...(errObj.code ? { code: errObj.code } : {}),
        },
        { status: res.status >= 400 && res.status < 500 ? res.status : 502 }
      )
      if (res.status === 401) {
        clearCustomerTokenCookie(response)
      }
      return response
    }

    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    })
  } catch {
    return NextResponse.json(
      { error: "Gagal terhubung ke layanan akun backend." },
      { status: 502 }
    )
  }
}

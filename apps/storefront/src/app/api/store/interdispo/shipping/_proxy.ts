import { NextRequest, NextResponse } from "next/server"
import { MEDUSA_PUBLISHABLE_KEY, SERVER_BACKEND_URL } from "@/lib/api/config"
import { requestIdHeader } from "@/lib/api/request-id"
import { clientIpHeaders } from "@/lib/api/client-ip"
import { getCustomerTokenFromRequest } from "../auth/_session"

const PROXY_TIMEOUT_MS = 8000

export function buildStoreBackendHeaders(req: NextRequest): HeadersInit {
  const headers: Record<string, string> = {
    ...requestIdHeader(req),
    ...clientIpHeaders(req),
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
  } else {
    const customerToken = getCustomerTokenFromRequest(req)
    if (customerToken) {
      headers["authorization"] = `Bearer ${customerToken}`
    }
  }
  const guestToken = req.headers.get("x-guest-token")
  if (guestToken) {
    headers["x-guest-token"] = guestToken
  }
  return headers
}

export async function forwardBackendJson(
  req: NextRequest,
  backendPath: string,
  options: {
    method: "GET" | "POST"
    body?: unknown
    fallbackError: string
  }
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
      headers: buildStoreBackendHeaders(req),
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const errObj = data as {
        error?: string
        message?: string
        code?: string
        details?: unknown
      }
      return NextResponse.json(
        {
          ...errObj,
          error:
            errObj.error ??
            errObj.message ??
            `${options.fallbackError} (${res.status}).`,
        },
        { status: res.status >= 400 && res.status < 500 ? res.status : 502 }
      )
    }

    return NextResponse.json(data, {
      status: res.status,
      headers: { "Cache-Control": "no-store" },
    })
  } catch {
    return NextResponse.json(
      { error: options.fallbackError },
      { status: 502 }
    )
  }
}

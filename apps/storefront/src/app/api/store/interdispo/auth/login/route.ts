import { NextRequest, NextResponse } from "next/server"
import { SERVER_BACKEND_URL } from "@/lib/api/config"
import { clientIpHeaders } from "@/lib/api/client-ip"
import { buildBackendHeaders, setCustomerTokenCookie } from "../_session"

export const dynamic = "force-dynamic"

interface LoginBody {
  email?: string
  identity?: string
  password?: string
}

// POST /api/store/interdispo/auth/login
export async function POST(req: NextRequest) {
  if (!SERVER_BACKEND_URL) {
    return NextResponse.json(
      { error: "Backend URL tidak terkonfigurasi." },
      { status: 502 }
    )
  }

  const body = (await req.json().catch(() => null)) as LoginBody | null
  const identity = (body?.identity || body?.email || "").trim()
  const password = body?.password || ""

  if (!identity || !password) {
    return NextResponse.json(
      { error: "Email atau nomor WhatsApp dan kata sandi wajib diisi." },
      { status: 400 }
    )
  }

  try {
    const authRes = await fetch(`${SERVER_BACKEND_URL}/store/interdispo/auth/login`, {
      method: "POST",
      headers: { ...buildBackendHeaders(null), ...clientIpHeaders(req) },
      body: JSON.stringify({ identity, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })

    const authData = (await authRes.json().catch(() => ({}))) as {
      token?: string
      profile?: unknown
      customer?: unknown
      message?: string
      error?: string
      code?: string
    }

    if (!authRes.ok || !authData.token) {
      return NextResponse.json(
        {
          error:
            authData.error ||
            authData.message ||
            "Email, nomor WhatsApp, atau kata sandi tidak sesuai.",
          ...(authData.code ? { code: authData.code } : {}),
        },
        { status: authRes.status >= 400 && authRes.status < 500 ? authRes.status : 502 }
      )
    }

    const customer = authData.profile ?? authData.customer
    if (!customer) {
      return NextResponse.json(
        { error: "Gagal memuat profil pelanggan." },
        { status: 502 }
      )
    }

    const response = NextResponse.json(
      { customer },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
    setCustomerTokenCookie(response, authData.token)
    return response
  } catch {
    return NextResponse.json(
      { error: "Gagal terhubung ke layanan autentikasi backend." },
      { status: 502 }
    )
  }
}

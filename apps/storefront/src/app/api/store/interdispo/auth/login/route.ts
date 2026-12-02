import { NextRequest, NextResponse } from "next/server"
import { SERVER_BACKEND_URL } from "@/lib/api/config"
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
  const email = (body?.email || body?.identity || "").trim()
  const password = body?.password || ""

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email dan kata sandi wajib diisi." },
      { status: 400 }
    )
  }

  try {
    const authRes = await fetch(`${SERVER_BACKEND_URL}/auth/customer/emailpass`, {
      method: "POST",
      headers: buildBackendHeaders(null),
      body: JSON.stringify({ email, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })

    const authData = (await authRes.json().catch(() => ({}))) as {
      token?: string
      message?: string
      error?: string
    }

    if (!authRes.ok || !authData.token) {
      return NextResponse.json(
        {
          error:
            authData.error ||
            authData.message ||
            "Email atau kata sandi tidak sesuai.",
        },
        { status: authRes.status === 401 || authRes.status === 400 ? 401 : 502 }
      )
    }

    const profileRes = await fetch(
      `${SERVER_BACKEND_URL}/store/interdispo/account/profile`,
      {
        method: "GET",
        headers: buildBackendHeaders(authData.token),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    )

    const profileData = (await profileRes.json().catch(() => ({}))) as {
      profile?: unknown
      customer?: unknown
      error?: string
      message?: string
    }

    if (!profileRes.ok) {
      return NextResponse.json(
        {
          error:
            profileData.error ||
            profileData.message ||
            "Gagal memuat profil pelanggan.",
        },
        { status: profileRes.status >= 400 && profileRes.status < 500 ? profileRes.status : 502 }
      )
    }

    const customer = profileData.profile ?? profileData.customer ?? profileData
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

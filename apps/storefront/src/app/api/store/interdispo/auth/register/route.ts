import { NextRequest, NextResponse } from "next/server"
import { SERVER_BACKEND_URL } from "@/lib/api/config"
import { clientIpHeaders } from "@/lib/api/client-ip"
import { buildBackendHeaders, setCustomerTokenCookie } from "../_session"

export const dynamic = "force-dynamic"

interface RegisterBody {
  name?: string
  first_name?: string
  last_name?: string
  email?: string
  phone?: string
  password?: string
  acceptedTerms?: boolean
}

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { firstName: "Pelanggan", lastName: "" }
  if (parts.length === 1) return { firstName: parts[0], lastName: "" }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  }
}

// POST /api/store/interdispo/auth/register
export async function POST(req: NextRequest) {
  if (!SERVER_BACKEND_URL) {
    return NextResponse.json(
      { error: "Backend URL tidak terkonfigurasi." },
      { status: 502 }
    )
  }

  const body = (await req.json().catch(() => null)) as RegisterBody | null
  const email = (body?.email || "").trim().toLowerCase()
  const password = body?.password || ""
  const phone = (body?.phone || "").trim()
  const { firstName, lastName } = body?.first_name
    ? { firstName: body.first_name.trim(), lastName: (body.last_name || "").trim() }
    : splitFullName(body?.name || "")

  if (!email || !password || !firstName) {
    return NextResponse.json(
      { error: "Nama lengkap, email, dan kata sandi wajib diisi." },
      { status: 400 }
    )
  }

  // UU PDP: an account is only created with explicit consent to the privacy policy and terms.
  if (body?.acceptedTerms !== true) {
    return NextResponse.json(
      { error: "Setujui Ketentuan Layanan & Kebijakan Privasi untuk mendaftar." },
      { status: 400 }
    )
  }

  try {
    // 1. Register emailpass identity in Medusa Auth
    const regRes = await fetch(
      `${SERVER_BACKEND_URL}/auth/customer/emailpass/register`,
      {
        method: "POST",
        headers: { ...buildBackendHeaders(null), ...clientIpHeaders(req) },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    )

    const regData = (await regRes.json().catch(() => ({}))) as {
      token?: string
      message?: string
      error?: string
    }

    if (!regRes.ok || !regData.token) {
      return NextResponse.json(
        {
          error:
            regData.error ||
            regData.message ||
            "Pendaftaran gagal. Email mungkin sudah terdaftar.",
        },
        { status: regRes.status >= 400 && regRes.status < 500 ? regRes.status : 502 }
      )
    }

    // 2. Create Medusa Customer record linked to registration token
    const custRes = await fetch(`${SERVER_BACKEND_URL}/store/customers`, {
      method: "POST",
      headers: { ...buildBackendHeaders(regData.token), ...clientIpHeaders(req) },
      body: JSON.stringify({
        email,
        first_name: firstName,
        last_name: lastName,
        phone: phone || undefined,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })

    const custData = (await custRes.json().catch(() => ({}))) as {
      customer?: unknown
      message?: string
      error?: string
    }

    if (!custRes.ok) {
      return NextResponse.json(
        {
          error:
            custData.error ||
            custData.message ||
            "Gagal membuat profil pelanggan.",
        },
        { status: custRes.status >= 400 && custRes.status < 500 ? custRes.status : 502 }
      )
    }

    // 3. Re-authenticate so JWT includes actor_id = customer.id
    let sessionToken = regData.token
    const loginRes = await fetch(`${SERVER_BACKEND_URL}/auth/customer/emailpass`, {
      method: "POST",
      headers: { ...buildBackendHeaders(null), ...clientIpHeaders(req) },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })
    if (loginRes.ok) {
      const loginData = (await loginRes.json().catch(() => ({}))) as { token?: string }
      if (loginData.token) {
        sessionToken = loginData.token
      }
    }

    // 4. Claim any prior guest orders and send welcome notifications
    let customerPayload: unknown = custData.customer ?? custData
    let claimedOrdersCount = 0
    const postRegRes = await fetch(
      `${SERVER_BACKEND_URL}/store/interdispo/auth/post-register`,
      {
        method: "POST",
        headers: { ...buildBackendHeaders(sessionToken), ...clientIpHeaders(req) },
        body: JSON.stringify({ acceptedTerms: true }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    ).catch(() => null)

    if (postRegRes && postRegRes.ok) {
      const postRegData = (await postRegRes.json().catch(() => ({}))) as {
        profile?: unknown
        customer?: unknown
        claimedOrdersCount?: number
      }
      claimedOrdersCount = Number(postRegData.claimedOrdersCount ?? 0)
      if (postRegData.profile || postRegData.customer) {
        customerPayload = postRegData.profile ?? postRegData.customer
      }
    } else {
      const profileRes = await fetch(
        `${SERVER_BACKEND_URL}/store/interdispo/account/profile`,
        {
          method: "GET",
          headers: { ...buildBackendHeaders(sessionToken), ...clientIpHeaders(req) },
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        }
      ).catch(() => null)
      if (profileRes && profileRes.ok) {
        const profileData = (await profileRes.json().catch(() => ({}))) as {
          profile?: unknown
          customer?: unknown
        }
        customerPayload = profileData.profile ?? profileData.customer ?? profileData
      }
    }

    const response = NextResponse.json(
      { customer: customerPayload, claimedOrdersCount },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    )
    setCustomerTokenCookie(response, sessionToken)
    return response
  } catch {
    return NextResponse.json(
      { error: "Gagal terhubung ke layanan pendaftaran backend." },
      { status: 502 }
    )
  }
}

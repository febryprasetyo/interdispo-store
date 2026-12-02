import { NextRequest, NextResponse } from "next/server"
import { SERVER_BACKEND_URL } from "@/lib/api/config"
import { buildBackendHeaders, getCustomerTokenFromRequest } from "../../auth/_session"

export const dynamic = "force-dynamic"

// POST /api/store/interdispo/returns/upload-video
export async function POST(req: NextRequest) {
  if (!SERVER_BACKEND_URL) {
    return NextResponse.json(
      { error: "Backend URL tidak terkonfigurasi." },
      { status: 502 }
    )
  }

  try {
    const formData = await req.formData()
    const token = getCustomerTokenFromRequest(req)
    // Omit Content-Type so fetch automatically sets multipart/form-data boundary
    const headers = buildBackendHeaders(token, null)

    const guestToken = req.headers.get("x-guest-token")
    if (guestToken) {
      headers["x-guest-token"] = guestToken
    }

    const res = await fetch(
      `${SERVER_BACKEND_URL}/store/interdispo/returns/upload-video`,
      {
        method: "POST",
        headers,
        body: formData,
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
      }
    )

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const errObj = data as { message?: string; error?: string; code?: string }
      return NextResponse.json(
        {
          error:
            errObj.error ??
            errObj.message ??
            `Gagal mengunggah video unboxing (${res.status}).`,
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
      { error: "Gagal terhubung ke layanan upload video backend." },
      { status: 502 }
    )
  }
}

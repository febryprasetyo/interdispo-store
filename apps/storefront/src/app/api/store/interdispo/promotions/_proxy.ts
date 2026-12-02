import { NextRequest, NextResponse } from "next/server"
import { MEDUSA_PUBLISHABLE_KEY, SERVER_BACKEND_URL } from "@/lib/api/config"

const PROXY_TIMEOUT_MS = 5000

function buildBackendHeaders(): HeadersInit {
  return MEDUSA_PUBLISHABLE_KEY
    ? {
        "Content-Type": "application/json",
        "x-publishable-api-key": MEDUSA_PUBLISHABLE_KEY,
      }
    : { "Content-Type": "application/json" }
}

export async function proxyGetPromotions(): Promise<NextResponse> {
  if (!SERVER_BACKEND_URL) {
    return NextResponse.json(
      { error: "Backend URL tidak terkonfigurasi.", promotions: [] },
      { status: 502 }
    )
  }

  try {
    const res = await fetch(`${SERVER_BACKEND_URL}/store/interdispo/promotions`, {
      method: "GET",
      headers: buildBackendHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            (data as { message?: string; error?: string }).message ??
            (data as { error?: string }).error ??
            `Gagal memuat daftar promo (${res.status}).`,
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
      { error: "Gagal terhubung ke layanan promo backend." },
      { status: 502 }
    )
  }
}

export async function proxyValidatePromotion(req: NextRequest): Promise<NextResponse> {
  if (!SERVER_BACKEND_URL) {
    return NextResponse.json(
      {
        is_valid: false,
        message: "Backend URL tidak terkonfigurasi.",
        discount_amount: 0,
      },
      { status: 502 }
    )
  }

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json(
      {
        is_valid: false,
        message: "Format payload request promo tidak valid.",
        discount_amount: 0,
      },
      { status: 400 }
    )
  }

  const code = typeof body.code === "string" ? body.code.trim() : ""
  const subtotal = typeof body.subtotal === "number" ? body.subtotal : Number(body.subtotal ?? 0)
  const rawShipping = body.shippingFee ?? body.shipping_fee
  const shippingFee =
    typeof rawShipping === "number"
      ? rawShipping
      : rawShipping !== undefined
        ? Number(rawShipping)
        : undefined

  if (!code || Number.isNaN(subtotal)) {
    return NextResponse.json(
      {
        is_valid: false,
        message: "Kode promo dan subtotal wajib diisi.",
        discount_amount: 0,
      },
      { status: 400 }
    )
  }

  try {
    const res = await fetch(
      `${SERVER_BACKEND_URL}/store/interdispo/promotions/validate`,
      {
        method: "POST",
        headers: buildBackendHeaders(),
        body: JSON.stringify({
          code,
          subtotal,
          ...(shippingFee !== undefined && !Number.isNaN(shippingFee)
            ? { shippingFee }
            : {}),
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
      }
    )

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const errObj = data as { message?: string; error?: string; code?: string }
      return NextResponse.json(
        {
          is_valid: false,
          message:
            errObj.message ??
            errObj.error ??
            "Kode promo tidak valid atau tidak memenuhi syarat.",
          discount_amount: 0,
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
      {
        is_valid: false,
        message: "Gagal memvalidasi kode promo ke layanan backend.",
        discount_amount: 0,
      },
      { status: 502 }
    )
  }
}

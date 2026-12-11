import crypto from "crypto"
import type { PaymentChannel, PaymentInstruction } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type {
  MidtransCancelResult,
  MidtransChargeInput,
  MidtransChargeResult,
  MidtransStatusResult,
  MidtransWebhookBody,
  PaymentGatewayProvider,
} from "./types"
import { assertChargeAccepted } from "./errors"

/**
 * Halaman pembayaran order di storefront, tujuan kembali setelah membayar di aplikasi GoPay/ShopeePay.
 * Tanpa guest token (token akses order tidak dibagikan ke pihak ketiga): halaman memakai sesi login
 * atau data order di browser pelanggan. Tanpa STOREFRONT_PUBLIC_URL, Midtrans memakai Finish Redirect URL
 * di dashboard.
 */
export function buildPaymentCallbackUrl(
  displayId: string,
  env: NodeJS.ProcessEnv = process.env
): string | null {
  const base = env.STOREFRONT_PUBLIC_URL?.trim().replace(/\/+$/, "")
  if (!base || !/^https?:\/\//.test(base)) return null
  return `${base}/checkout/payment/${encodeURIComponent(displayId)}`
}

function getMidtransBaseUrl(): string {
  return process.env.MIDTRANS_IS_PRODUCTION === "true"
    ? "https://api.midtrans.com/v2"
    : "https://api.sandbox.midtrans.com/v2"
}

export function computeMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string | number,
  serverKey: string
): string {
  const raw = `${orderId}${statusCode}${String(grossAmount)}${serverKey}`
  return crypto.createHash("sha512").update(raw).digest("hex")
}

function buildChargeBody(input: MidtransChargeInput): Record<string, unknown> {
  const grossAmount = Math.round(input.grossAmount)
  const itemDetails = input.items.map((item) => ({
    id: (item.sku || item.id).slice(0, 50),
    price: Math.round(item.price),
    quantity: item.quantity,
    name: item.title.slice(0, 50),
  }))
  const itemsSum = itemDetails.reduce((s, it) => s + it.price * it.quantity, 0)
  const diff = grossAmount - itemsSum
  if (diff !== 0) {
    itemDetails.push({
      id: "SHIPPING_FEE_ADJ",
      price: diff,
      quantity: 1,
      name: diff > 0 ? "Ongkos Kirim & Asuransi" : "Diskon Promo",
    })
  }

  const base: Record<string, unknown> = {
    transaction_details: {
      order_id: input.midtransOrderId,
      gross_amount: grossAmount,
    },
    customer_details: {
      first_name: input.customer.name,
      email: input.customer.email,
      phone: input.customer.phone,
    },
    item_details: itemDetails,
    custom_expiry: {
      expiry_duration: input.expiryMinutes,
      unit: "minute",
    },
  }

  switch (input.channel) {
    case "qris":
      return { ...base, payment_type: "qris", qris: { acquirer: "gopay" } }
    case "va_bca":
    case "va_bni":
    case "va_bri":
    case "va_cimb":
    case "va_bsi":
      return {
        ...base,
        payment_type: "bank_transfer",
        bank_transfer: { bank: input.channel.replace("va_", "") },
      }
    case "va_mandiri":
      return {
        ...base,
        payment_type: "echannel",
        echannel: { bill_info1: "Payment:", bill_info2: `Order ${input.displayId}` },
      }
    case "va_permata":
    case "va_danamon":
    case "va_seabank":
    case "va_saqu":
    case "va_other":
      return { ...base, payment_type: "permata" }
    case "gopay": {
      const callbackUrl = buildPaymentCallbackUrl(input.displayId)
      return {
        ...base,
        payment_type: "gopay",
        ...(callbackUrl ? { gopay: { enable_callback: true, callback_url: callbackUrl } } : {}),
      }
    }
    case "shopeepay": {
      const callbackUrl = buildPaymentCallbackUrl(input.displayId)
      return {
        ...base,
        payment_type: "shopeepay",
        ...(callbackUrl ? { shopeepay: { callback_url: callbackUrl } } : {}),
      }
    }
    case "cc":
      return {
        ...base,
        payment_type: "credit_card",
        credit_card: { token_id: input.cardTokenId, authentication: true },
      }
  }
}

function parseInstruction(
  channel: PaymentChannel,
  raw: Record<string, unknown>,
  expiresAtIso: string
): PaymentInstruction {
  const vaNumbers = Array.isArray(raw.va_numbers)
    ? (raw.va_numbers as Array<{ bank?: string; va_number?: string }>)
    : []
  const actions = Array.isArray(raw.actions)
    ? (raw.actions as Array<{ name?: string; url?: string }>)
    : []

  const qrAction = actions.find((a) => a.name === "generate-qr-code")?.url
  const deeplinkAction = actions.find((a) => a.name === "deeplink-redirect")?.url

  return {
    channel,
    va_number:
      vaNumbers[0]?.va_number ??
      (typeof raw.permata_va_number === "string" ? raw.permata_va_number : undefined),
    biller_code: typeof raw.biller_code === "string" ? raw.biller_code : undefined,
    bill_key: typeof raw.bill_key === "string" ? raw.bill_key : undefined,
    qr_string: typeof raw.qr_string === "string" ? raw.qr_string : undefined,
    qr_code_url: qrAction,
    deeplink_url: deeplinkAction,
    redirect_url: typeof raw.redirect_url === "string" ? raw.redirect_url : undefined,
    expires_at: expiresAtIso,
  }
}

export class LiveMidtransProvider implements PaymentGatewayProvider {
  readonly mode = "live" as const
  private readonly serverKey: string

  constructor(serverKey: string) {
    this.serverKey = serverKey
  }

  private authHeaders(): Record<string, string> {
    const encoded = Buffer.from(`${this.serverKey}:`).toString("base64")
    return {
      Authorization: `Basic ${encoded}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    }
  }

  async charge(input: MidtransChargeInput): Promise<MidtransChargeResult> {
    const res = await fetch(`${getMidtransBaseUrl()}/charge`, {
      method: "POST",
      headers: this.authHeaders(),
      body: JSON.stringify(buildChargeBody(input)),
    })
    const raw = (await res.json().catch(() => ({}))) as Record<string, unknown>
    assertChargeAccepted(res.status, raw)
    const expiresAtIso = new Date(Date.now() + input.expiryMinutes * 60 * 1000).toISOString()
    return {
      transaction_id: String(raw.transaction_id ?? ""),
      order_id: String(raw.order_id ?? input.midtransOrderId),
      payment_type: String(raw.payment_type ?? input.channel),
      transaction_status: String(raw.transaction_status ?? "pending"),
      gross_amount: Number(raw.gross_amount ?? input.grossAmount),
      channel: input.channel,
      expires_at: expiresAtIso,
      instruction: parseInstruction(input.channel, raw, expiresAtIso),
      raw_response: raw,
    }
  }

  async getStatus(gatewayOrderId: string): Promise<MidtransStatusResult> {
    const res = await fetch(
      `${getMidtransBaseUrl()}/${encodeURIComponent(gatewayOrderId)}/status`,
      { method: "GET", headers: this.authHeaders() }
    )
    const raw = (await res.json()) as Record<string, unknown>
    if (!res.ok) {
      throw new Error(`Midtrans status failed (${res.status}): ${String(raw.status_message ?? res.statusText)}`)
    }
    return {
      transaction_id: raw.transaction_id ? String(raw.transaction_id) : null,
      order_id: String(raw.order_id ?? gatewayOrderId),
      transaction_status: String(raw.transaction_status ?? "pending"),
      payment_type: String(raw.payment_type ?? ""),
      gross_amount: Number(raw.gross_amount ?? 0),
      fraud_status: raw.fraud_status ? String(raw.fraud_status) : undefined,
      raw_response: raw,
    }
  }

  async cancel(gatewayOrderId: string): Promise<MidtransCancelResult> {
    const res = await fetch(
      `${getMidtransBaseUrl()}/${encodeURIComponent(gatewayOrderId)}/cancel`,
      { method: "POST", headers: this.authHeaders() }
    )
    const raw = (await res.json()) as Record<string, unknown>
    if (!res.ok) {
      throw new Error(`Midtrans cancel failed (${res.status}): ${String(raw.status_message ?? res.statusText)}`)
    }
    return {
      order_id: String(raw.order_id ?? gatewayOrderId),
      transaction_status: String(raw.transaction_status ?? "cancel"),
      raw_response: raw,
    }
  }

  verifyWebhookSignature(payload: MidtransWebhookBody): boolean {
    if (!payload.signature_key || !payload.order_id || !payload.status_code || payload.gross_amount === undefined) {
      return false
    }
    const expected = computeMidtransSignature(
      payload.order_id,
      String(payload.status_code),
      payload.gross_amount,
      this.serverKey
    )
    const expectedBuf = Buffer.from(expected, "utf8")
    const actualBuf = Buffer.from(payload.signature_key.toLowerCase(), "utf8")
    if (expectedBuf.length !== actualBuf.length) return false
    return crypto.timingSafeEqual(expectedBuf, actualBuf)
  }
}

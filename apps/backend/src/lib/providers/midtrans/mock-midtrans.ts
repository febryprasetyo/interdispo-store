import crypto from "crypto"
import type { PaymentChannel, PaymentInstruction } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../../db"
import type {
  MidtransCancelResult,
  MidtransChargeInput,
  MidtransChargeResult,
  MidtransStatusResult,
  MidtransWebhookBody,
  PaymentGatewayProvider,
} from "./types"

function deterministicDigits(seed: string, length: number): string {
  const hex = crypto.createHash("sha256").update(seed).digest("hex")
  let digits = ""
  for (let i = 0; i < hex.length && digits.length < length; i++) {
    const n = parseInt(hex[i], 16)
    digits += String(n % 10)
  }
  while (digits.length < length) digits += "0"
  return digits.slice(0, length)
}

function formatMidtransTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000)
  return `${wib.getUTCFullYear()}-${pad(wib.getUTCMonth() + 1)}-${pad(wib.getUTCDate())} ${pad(
    wib.getUTCHours()
  )}:${pad(wib.getUTCMinutes())}:${pad(wib.getUTCSeconds())} +0700`
}

function buildEmvcoQrString(midtransOrderId: string, grossAmount: number): string {
  const amt = String(Math.round(grossAmount))
  const ref = midtransOrderId.replace(/[^A-Za-z0-9-]/g, "").slice(0, 24)
  const payload =
    `00020101021226660014ID.CO.GOPAY.WWW01189360091400000000000215${ref.padEnd(15, "0").slice(0, 15)}0303UME` +
    `51440014ID.CO.QRIS.WWW0215ID10200123456780303UME52045912530336054${String(amt.length).padStart(2, "0")}${amt}` +
    `5802ID5915INTERDISPO STORE6007JAKARTA61051393062240520${ref}6304`
  const crc = crypto.createHash("md5").update(payload).digest("hex").slice(0, 4).toUpperCase()
  return `${payload}${crc}`
}

function buildMockCorePayload(
  input: MidtransChargeInput,
  transactionId: string,
  expiresAt: Date
): { paymentType: string; instruction: PaymentInstruction; raw: Record<string, unknown> } {
  const expiryIso = expiresAt.toISOString()
  const expiryTime = formatMidtransTime(expiresAt)
  const grossStr = `${Math.round(input.grossAmount)}.00`
  const baseRaw = {
    status_code: "201",
    status_message: "Success, transaction is found",
    transaction_id: transactionId,
    order_id: input.midtransOrderId,
    merchant_id: "G000000000",
    gross_amount: grossStr,
    currency: "IDR",
    transaction_time: formatMidtransTime(new Date()),
    transaction_status: "pending",
    fraud_status: "accept",
    expiry_time: expiryTime,
  }

  const ch: PaymentChannel = input.channel
  if (ch === "qris") {
    const qrString = buildEmvcoQrString(input.midtransOrderId, input.grossAmount)
    const qrUrl = `https://api.sandbox.midtrans.com/v2/qris/${transactionId}/qr-code`
    return {
      paymentType: "qris",
      instruction: {
        channel: "qris",
        qr_string: qrString,
        qr_code_url: qrUrl,
        expires_at: expiryIso,
      },
      raw: {
        ...baseRaw,
        payment_type: "qris",
        acquirer: "gopay",
        qr_string: qrString,
        actions: [{ name: "generate-qr-code", method: "GET", url: qrUrl }],
      },
    }
  }

  if (ch === "va_bca" || ch === "va_bni" || ch === "va_bri") {
    const bank = ch.replace("va_", "")
    const prefix = bank === "bca" ? "70001" : bank === "bni" ? "8808" : "26215"
    const vaNumber = `${prefix}${deterministicDigits(`${input.midtransOrderId}:${bank}`, 11)}`
    return {
      paymentType: "bank_transfer",
      instruction: {
        channel: ch,
        va_number: vaNumber,
        expires_at: expiryIso,
      },
      raw: {
        ...baseRaw,
        payment_type: "bank_transfer",
        va_numbers: [{ bank, va_number: vaNumber }],
      },
    }
  }

  if (ch === "va_mandiri") {
    const billerCode = "70012"
    const billKey = deterministicDigits(`${input.midtransOrderId}:mandiri`, 12)
    return {
      paymentType: "echannel",
      instruction: {
        channel: "va_mandiri",
        biller_code: billerCode,
        bill_key: billKey,
        expires_at: expiryIso,
      },
      raw: {
        ...baseRaw,
        payment_type: "echannel",
        biller_code: billerCode,
        bill_key: billKey,
      },
    }
  }

  if (
    ch === "va_permata" ||
    ch === "va_cimb" ||
    ch === "va_bsi" ||
    ch === "va_danamon" ||
    ch === "va_seabank" ||
    ch === "va_saqu" ||
    ch === "va_other"
  ) {
    const permataVa = `8528${deterministicDigits(`${input.midtransOrderId}:${ch}`, 12)}`
    return {
      paymentType: "permata",
      instruction: {
        channel: ch,
        permata_va_number: permataVa,
        va_number: permataVa,
        expires_at: expiryIso,
      } as PaymentInstruction,
      raw: {
        ...baseRaw,
        payment_type: "permata",
        permata_va_number: permataVa,
      },
    }
  }

  if (ch === "gopay" || ch === "shopeepay") {
    const qrUrl = `https://api.sandbox.midtrans.com/v2/${ch}/${transactionId}/qr-code`
    const deeplink = `/api/store/interdispo/guest-orders/${encodeURIComponent(
      input.displayId
    )}/simulate-payment?action=settlement&channel=${ch}`
    return {
      paymentType: ch,
      instruction: {
        channel: ch,
        qr_code_url: qrUrl,
        deeplink_url: deeplink,
        expires_at: expiryIso,
      },
      raw: {
        ...baseRaw,
        payment_type: ch,
        actions: [
          { name: "generate-qr-code", method: "GET", url: qrUrl },
          { name: "deeplink-redirect", method: "GET", url: deeplink },
        ],
      },
    }
  }

  const redirectUrl = `https://api.sandbox.midtrans.com/v2/3ds/redirect/${transactionId}`
  return {
    paymentType: "credit_card",
    instruction: {
      channel: "cc",
      redirect_url: redirectUrl,
      expires_at: expiryIso,
    },
    raw: {
      ...baseRaw,
      payment_type: "credit_card",
      redirect_url: redirectUrl,
    },
  }
}

export class MockMidtransProvider implements PaymentGatewayProvider {
  readonly mode = "mock" as const

  async charge(input: MidtransChargeInput): Promise<MidtransChargeResult> {
    const transactionId = `mock-tx-${crypto.randomUUID()}`
    const expiresAt = new Date(Date.now() + input.expiryMinutes * 60 * 1000)
    const { paymentType, instruction, raw } = buildMockCorePayload(input, transactionId, expiresAt)

    return {
      transaction_id: transactionId,
      order_id: input.midtransOrderId,
      payment_type: paymentType,
      transaction_status: "pending",
      gross_amount: Math.round(input.grossAmount),
      channel: input.channel,
      expires_at: expiresAt.toISOString(),
      instruction,
      raw_response: raw,
    }
  }

  async getStatus(gatewayOrderId: string): Promise<MidtransStatusResult> {
    const res = await getPgPool().query<{
      transaction_id: string | null
      midtrans_order_id: string
      transaction_status: string
      payment_type: string
      gross_amount: string
      raw_response: Record<string, unknown> | null
    }>(
      `SELECT transaction_id, midtrans_order_id, transaction_status, payment_type, gross_amount, raw_response
       FROM interdispo_payment_attempts
       WHERE midtrans_order_id = $1
       LIMIT 1`,
      [gatewayOrderId]
    )
    const row = res.rows[0]
    if (!row) {
      throw new Error(`MockMidtransProvider: attempt "${gatewayOrderId}" not found`)
    }
    return {
      transaction_id: row.transaction_id,
      order_id: row.midtrans_order_id,
      transaction_status: row.transaction_status,
      payment_type: row.payment_type,
      gross_amount: Number(row.gross_amount),
      raw_response: row.raw_response ?? {},
    }
  }

  async cancel(gatewayOrderId: string): Promise<MidtransCancelResult> {
    await getPgPool().query(
      `UPDATE interdispo_payment_attempts
       SET transaction_status = 'cancel', updated_at = NOW()
       WHERE midtrans_order_id = $1 AND transaction_status = 'pending'`,
      [gatewayOrderId]
    )
    return {
      order_id: gatewayOrderId,
      transaction_status: "cancel",
      raw_response: { status_code: "200", order_id: gatewayOrderId, transaction_status: "cancel" },
    }
  }

  verifyWebhookSignature(_payload: MidtransWebhookBody): boolean {
    return true
  }
}

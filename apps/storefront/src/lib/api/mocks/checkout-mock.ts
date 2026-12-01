import shippingJson from "@/mocks/data/shipping.json"
import type {
  BiteshipAreaOption,
  BiteshipRateOption,
  ChargePaymentPayload,
  CheckoutCompletePayload,
  CheckoutCompleteResponse,
  PaymentChargeResponse,
  PaymentChannel,
  PaymentInstruction,
  ShippingRatesPayload,
} from "../types"

interface RawShippingFile {
  freeShippingThreshold: number
  shippingInsuranceFee: number
  areas: BiteshipAreaOption[]
  baseRates: BiteshipRateOption[]
}

const SHIPPING_DATA = shippingJson as RawShippingFile

export function mockSearchShippingAreas(query?: string): BiteshipAreaOption[] {
  const q = query?.trim().toLowerCase() ?? ""
  if (!q) return SHIPPING_DATA.areas

  return SHIPPING_DATA.areas.filter(
    (a) =>
      a.label.toLowerCase().includes(q) ||
      a.city.toLowerCase().includes(q) ||
      a.district.toLowerCase().includes(q) ||
      (a.province ?? "").toLowerCase().includes(q) ||
      a.postalCode.includes(q)
  )
}

export function mockGetShippingRates(
  payload: ShippingRatesPayload
): BiteshipRateOption[] {
  const area =
    SHIPPING_DATA.areas.find((a) => a.id === payload.areaId) ??
    SHIPPING_DATA.areas[0]

  const multiplier = area.zoneMultiplier ?? 1
  const weightKg = Math.max(1, Math.ceil((payload.weightGrams ?? 1000) / 1000))
  const roundTo500 = (n: number) => Math.round(n / 500) * 500

  return SHIPPING_DATA.baseRates
    .filter((rate) => !rate.is_instant || area.instantAvailable)
    .map((rate) => {
      const weightFactor = rate.is_instant ? 1 : weightKg
      const adjustedPrice = roundTo500(rate.price * multiplier * weightFactor)
      let durationText = rate.duration_text
      if (
        !rate.is_instant &&
        (rate.courier_code === "jne" || rate.courier_code === "jnt")
      ) {
        durationText = multiplier <= 1.1 ? "1 - 2 hari" : "2 - 3 hari"
      }

      return {
        ...rate,
        price: adjustedPrice,
        insurance_fee: SHIPPING_DATA.shippingInsuranceFee,
        duration_text: durationText,
      }
    })
}

function hashDigits(seed: string, length: number): string {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  let out = ""
  let cur = Math.abs(hash)
  while (out.length < length) {
    cur = Math.abs(Math.imul(cur, 1103515245) + 12345)
    out += String(cur % 10)
  }
  return out.slice(0, length)
}

export function mockCompleteCheckout(
  payload: CheckoutCompletePayload
): CheckoutCompleteResponse {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  const randomSuffix = hashDigits(`${payload.cart_id}-${now.getTime()}`, 4)
  const displayId = `IDP-${y}${m}${d}-${randomSuffix}`
  const orderId = `ord_${displayId.toLowerCase().replace(/[^a-z0-9]/g, "")}`
  const insurance = payload.shipping_insurance ? payload.insurance_fee : 0
  const grossAmount = payload.subtotal + payload.shipping_fee + insurance
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()

  return {
    order_id: orderId,
    display_id: displayId,
    status: "awaiting_method",
    gross_amount: grossAmount,
    expires_at: expiresAt,
    payment_page_url: `/checkout/payment/${displayId}`,
  }
}

function buildMockInstruction(
  channel: PaymentChannel,
  midtransOrderId: string,
  expiresAt: string
): PaymentInstruction {
  const suffix = hashDigits(`${channel}-${midtransOrderId}`, 11)

  switch (channel) {
    case "va_bca":
      return { channel, va_number: `88010${suffix}`, expires_at: expiresAt }
    case "va_mandiri":
      return {
        channel,
        biller_code: "70012",
        bill_key: `902${suffix.slice(0, 9)}`,
        expires_at: expiresAt,
      }
    case "va_bni":
      return { channel, va_number: `88100${suffix}`, expires_at: expiresAt }
    case "va_bri":
      return { channel, va_number: `26215${suffix}`, expires_at: expiresAt }
    case "va_permata":
      return { channel, va_number: `85280${suffix}`, expires_at: expiresAt }
    case "qris":
      return {
        channel,
        qr_string: `00020101021226580016ID.CO.INTERDISPO5204504753033605802ID5915INTERDISPO STORE6007JAKARTA62240520${midtransOrderId}`,
        expires_at: expiresAt,
      }
    case "gopay":
      return {
        channel,
        deeplink_url: `gojek://gopay/merchanttransfer?order_id=${encodeURIComponent(midtransOrderId)}`,
        qr_string: `GOPAY:${midtransOrderId}`,
        expires_at: expiresAt,
      }
    case "shopeepay":
      return {
        channel,
        deeplink_url: `shopeeid://shopeepay?order_id=${encodeURIComponent(midtransOrderId)}`,
        qr_string: `SHOPEEPAY:${midtransOrderId}`,
        expires_at: expiresAt,
      }
    case "cc":
    default:
      return {
        channel,
        redirect_url: `/checkout/payment/${midtransOrderId.replace(/-A\d+$/, "")}`,
        expires_at: expiresAt,
      }
  }
}

export function mockChargePayment(
  displayId: string,
  payload: ChargePaymentPayload
): PaymentChargeResponse {
  const attemptNo = Math.max(1, payload.attempt_no || 1)
  const midtransOrderId = `${displayId}-A${attemptNo}`
  const orderId = `ord_${displayId.toLowerCase().replace(/[^a-z0-9]/g, "")}`
  const ttlMs =
    payload.channel === "qris" ||
    payload.channel === "gopay" ||
    payload.channel === "shopeepay"
      ? 15 * 60 * 1000
      : 24 * 60 * 60 * 1000
  const expiresAt = new Date(Date.now() + ttlMs).toISOString()

  return {
    order_id: orderId,
    display_id: displayId,
    midtrans_order_id: midtransOrderId,
    attempt_no: attemptNo,
    status: "pending",
    gross_amount: payload.gross_amount,
    instruction: buildMockInstruction(payload.channel, midtransOrderId, expiresAt),
  }
}

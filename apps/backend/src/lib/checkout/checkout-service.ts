import crypto from "crypto"
import type { PoolClient } from "pg"
import { getPgPool } from "../db"
import { hashGuestToken } from "../payments"
import { validatePromotionCode } from "../promotions"
import { getShippingAreaById, getShippingMode, getShippingProvider } from "../providers/biteship"
import { getPaymentMode } from "../providers/midtrans"
import { PointsRedeemError, applyRedeemInTx, getLoyaltyConfig } from "../loyalty"
import type { LoyaltySettings } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { lockAndVerifyStock, resolveCheckoutItems } from "./checkout-items"
import { type ResolvedCheckoutItem, persistCheckoutOrder } from "./order-persistence"
import { CheckoutError, type CheckoutCompleteInput, type CheckoutCompleteResult } from "./types"
import { assertUnpaidOrderQuota } from "./unpaid-quota"

async function findExistingIdempotentOrder(
  client: PoolClient,
  idempotencyKey: string
): Promise<CheckoutCompleteResult | null> {
  const res = await client.query<{
    order_id: string
    display_id: string
    payment_mode: string
    shipping_mode: string
    expires_at: Date | string | null
    metadata: Record<string, unknown> | null
  }>(
    `SELECT o.id AS order_id, m.display_id, m.payment_mode, m.shipping_mode, m.expires_at, o.metadata
     FROM "order" o
     JOIN interdispo_order_meta m ON m.order_id = o.id
     WHERE o.deleted_at IS NULL
       AND (m.idempotency_key = $1 OR o.metadata->>'idempotency_key' = $1)
     ORDER BY o.created_at
     LIMIT 1
     FOR UPDATE`,
    [idempotencyKey]
  )
  const row = res.rows[0]
  if (!row) return null

  const guestToken = crypto.randomBytes(24).toString("hex")
  await client.query(
    `UPDATE interdispo_order_meta SET guest_token_hash = $2, updated_at = NOW() WHERE order_id = $1`,
    [row.order_id, hashGuestToken(guestToken)]
  )

  const meta = row.metadata ?? {}
  return {
    displayId: row.display_id,
    orderId: row.order_id,
    guestToken,
    grossAmount: Math.round(Number(meta.gross_amount ?? 0)),
    subtotal: Math.round(Number(meta.subtotal ?? 0)),
    discountAmount: Math.round(Number(meta.discount_amount ?? 0)),
    pointsRedeemed: Math.round(Number(meta.points_redeemed ?? 0)),
    pointsDiscountAmount: Math.round(Number(meta.points_discount_amount ?? 0)),
    shippingFee: Math.round(Number(meta.shipping_fee ?? 0)),
    insuranceFee: Math.round(Number(meta.insurance_fee ?? 0)),
    expiresAt:
      row.expires_at instanceof Date
        ? row.expires_at.toISOString()
        : row.expires_at
          ? new Date(row.expires_at).toISOString()
          : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    paymentMode: row.payment_mode === "live" ? "live" : "mock",
    shippingMode: row.shipping_mode === "live" ? "live" : "mock",
    idempotent: true,
  }
}

const advisoryKey = (idempotencyKey: string) => `checkout:${idempotencyKey}`

/** Everything the order needs that can be computed without a transaction (pool reads + provider calls). */
interface CheckoutQuote {
  resolvedItems: ResolvedCheckoutItem[]
  matchedRate: Awaited<ReturnType<ReturnType<typeof getShippingProvider>["getRates"]>>["rates"][number]
  area: Awaited<ReturnType<typeof getShippingAreaById>>
  subtotal: number
  discountAmount: number
  /** Promo discount on products only (excludes the shipping discount); points are earned after it. */
  orderDiscountAmount: number
  /** Product subtotal after the order-level promo: the base for the points cap and earn basis. */
  productAmount: number
  pointsRedeemed: number
  pointsDiscountAmount: number
  loyaltySettings: LoyaltySettings | null
  shippingFee: number
  insuranceFee: number
  grossAmount: number
  appliedPromoId: string | null
  appliedPromoCode: string | null
}

async function buildCheckoutQuote(input: CheckoutCompleteInput): Promise<CheckoutQuote> {
  const resolvedItems = await resolveCheckoutItems(input.items)

  let subtotal = 0
  let totalWeightGrams = 0
  for (const { item, variant, unitPrice } of resolvedItems) {
    subtotal += unitPrice * item.quantity
    const itemWeight = variant.weight && variant.weight > 0 ? Number(variant.weight) : 250
    totalWeightGrams += itemWeight * item.quantity
  }

  const shippingProvider = getShippingProvider()
  const [ratesResult, area] = await Promise.all([
    shippingProvider.getRates({
      areaId: input.shipping.areaId,
      destinationPostalCode: input.shipping.postalCode,
      destinationLatitude: input.shipping.destinationLatitude,
      destinationLongitude: input.shipping.destinationLongitude,
      weightGrams: totalWeightGrams,
      subtotal,
    }),
    getShippingAreaById(input.shipping.areaId),
  ])

  const matchedRate = ratesResult.rates.find(
    (r) =>
      r.courier_code.toLowerCase() === input.shipping.courierCode.trim().toLowerCase() &&
      r.courier_service_code.toLowerCase() === input.shipping.courierServiceCode.trim().toLowerCase()
  )
  if (!matchedRate) {
    throw new CheckoutError(
      400,
      "INVALID_SHIPPING_METHOD",
      "Layanan pengiriman yang dipilih tidak tersedia untuk area tujuan."
    )
  }

  const shippingFee = Math.max(0, Math.round(matchedRate.price))
  const insuranceFee = input.shipping.insuranceEnabled ? Math.max(0, Math.round(matchedRate.insurance_fee)) : 0

  let orderDiscount = 0
  let shippingDiscount = 0
  let appliedPromoId: string | null = null
  let appliedPromoCode: string | null = null

  if (input.promoCode && input.promoCode.trim()) {
    const promoEval = await validatePromotionCode({ code: input.promoCode, subtotal, shippingFee })
    if (!promoEval.is_valid) {
      throw new CheckoutError(400, "INVALID_PROMO_CODE", promoEval.message ?? "Kode promo tidak valid.")
    }
    orderDiscount = Math.round(promoEval.order_discount_amount ?? 0)
    shippingDiscount = Math.round(promoEval.shipping_discount_amount ?? 0)
    appliedPromoId = promoEval.promotion?.id ?? null
    appliedPromoCode = promoEval.promotion?.code ?? input.promoCode.trim().toUpperCase()
  }

  // Poin Dispo: priced here, spent (and re-validated against the locked balance) in the transaction.
  const productAmount = Math.max(0, subtotal - orderDiscount)
  let pointsRedeemed = 0
  let pointsDiscountAmount = 0
  let loyaltySettings: LoyaltySettings | null = null
  if (input.pointsToRedeem && input.pointsToRedeem > 0) {
    if (!input.customerId) {
      throw new CheckoutError(400, "POINTS_NOT_ALLOWED", "Masuk ke akun Anda untuk memakai poin.")
    }
    loyaltySettings = (await getLoyaltyConfig()).settings
    pointsRedeemed = Math.round(input.pointsToRedeem)
    pointsDiscountAmount = pointsRedeemed * loyaltySettings.pointValueRupiah
    if (pointsDiscountAmount > productAmount) {
      throw new CheckoutError(409, "POINTS_BALANCE_CHANGED", "Potongan poin melebihi batas untuk keranjang ini.")
    }
  }

  return {
    resolvedItems,
    matchedRate,
    area,
    subtotal,
    discountAmount: orderDiscount + shippingDiscount,
    orderDiscountAmount: orderDiscount,
    productAmount,
    pointsRedeemed,
    pointsDiscountAmount,
    loyaltySettings,
    shippingFee,
    insuranceFee,
    grossAmount: Math.max(
      0,
      productAmount - pointsDiscountAmount + Math.max(0, shippingFee - shippingDiscount) + insuranceFee
    ),
    appliedPromoId,
    appliedPromoCode,
  }
}

/** Returns the order already created for this Idempotency-Key, waiting for an in-flight first request. */
async function replayExistingOrder(idempotencyKey: string): Promise<CheckoutCompleteResult | null> {
  const client = await getPgPool().connect()
  try {
    await client.query("BEGIN")
    await client.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [advisoryKey(idempotencyKey)])
    const existing = await findExistingIdempotentOrder(client, idempotencyKey)
    await client.query("COMMIT")
    return existing
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }
}

/**
 * Server-authoritative checkout. Lookups that use the shared pool (variants, shipping rates, area,
 * promo) run BEFORE the transaction connection is taken: holding a connection while waiting for a
 * second one from the same pool exhausts it under load (10 concurrent checkouts hung forever).
 * The transaction itself only uses its own client.
 */
export async function completeServerAuthoritativeCheckout(
  input: CheckoutCompleteInput
): Promise<CheckoutCompleteResult> {
  let quote: CheckoutQuote
  try {
    quote = await buildCheckoutQuote(input)
  } catch (err) {
    // A retried request must get its order back even when re-validation now fails
    // (e.g. the first request just used the last stock or the promo quota).
    if (err instanceof CheckoutError) {
      const existing = await replayExistingOrder(input.idempotencyKey)
      if (existing) return existing
    }
    throw err
  }

  const client = await getPgPool().connect()
  try {
    await client.query("BEGIN")

    // Serialize checkouts that share an Idempotency-Key (AC-2): a concurrent duplicate waits
    // here until the first commits, then finds its order below instead of creating another.
    // Released automatically at COMMIT/ROLLBACK. DB backstop: idx_interdispo_order_meta_idempotency_key.
    await client.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [advisoryKey(input.idempotencyKey)])

    const existing = await findExistingIdempotentOrder(client, input.idempotencyKey)
    if (existing) {
      await client.query("COMMIT")
      return existing
    }

    await assertUnpaidOrderQuota(client, {
      phone: input.customer.phone,
      email: input.customer.email,
      customerId: input.customerId,
      clientIp: input.clientIp,
    })

    await lockAndVerifyStock(client, quote.resolvedItems)

    const paymentMode = getPaymentMode()
    const shippingMode = getShippingMode()
    const persisted = await persistCheckoutOrder(client, {
      input,
      resolvedItems: quote.resolvedItems,
      matchedRate: quote.matchedRate,
      area: quote.area,
      subtotal: quote.subtotal,
      discountAmount: quote.discountAmount,
      orderDiscountAmount: quote.orderDiscountAmount,
      pointsRedeemed: quote.pointsRedeemed,
      pointsDiscountAmount: quote.pointsDiscountAmount,
      shippingFee: quote.shippingFee,
      insuranceFee: quote.insuranceFee,
      grossAmount: quote.grossAmount,
      appliedPromoId: quote.appliedPromoId,
      appliedPromoCode: quote.appliedPromoCode,
      paymentMode,
      shippingMode,
    })

    if (quote.pointsRedeemed > 0 && quote.loyaltySettings) {
      try {
        await applyRedeemInTx(client, {
          customerId: input.customerId,
          orderId: persisted.orderId,
          points: quote.pointsRedeemed,
          productAmount: quote.productAmount,
          settings: quote.loyaltySettings,
        })
      } catch (err) {
        if (err instanceof PointsRedeemError) {
          throw new CheckoutError(err.code === "POINTS_BALANCE_CHANGED" ? 409 : 400, err.code, err.message)
        }
        throw err
      }
    }

    await client.query("COMMIT")

    return {
      displayId: persisted.displayId,
      orderId: persisted.orderId,
      guestToken: persisted.guestToken,
      grossAmount: quote.grossAmount,
      subtotal: quote.subtotal,
      discountAmount: quote.discountAmount,
      pointsRedeemed: quote.pointsRedeemed,
      pointsDiscountAmount: quote.pointsDiscountAmount,
      shippingFee: quote.shippingFee,
      insuranceFee: quote.insuranceFee,
      expiresAt: persisted.expiresAt,
      paymentMode,
      shippingMode,
      idempotent: false,
    }
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }
}

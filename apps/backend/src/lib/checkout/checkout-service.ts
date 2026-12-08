import crypto from "crypto"
import type { PoolClient } from "pg"
import { getPgPool } from "../db"
import { hashGuestToken } from "../payments"
import { validatePromotionCode } from "../promotions"
import { getShippingAreaById, getShippingMode, getShippingProvider } from "../providers/biteship"
import { getPaymentMode } from "../providers/midtrans"
import {
  type ResolvedCheckoutItem,
  type ResolvedCheckoutVariant,
  persistCheckoutOrder,
} from "./order-persistence"
import {
  CheckoutError,
  type CheckoutCompleteInput,
  type CheckoutCompleteResult,
  type CheckoutItemInput,
} from "./types"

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

async function resolveAndLockItems(
  client: PoolClient,
  items: CheckoutItemInput[]
): Promise<ResolvedCheckoutItem[]> {
  const merged = new Map<string, CheckoutItemInput>()
  for (const item of items) {
    const key = item.variantId ? `id:${item.variantId}` : `sku:${item.sku}`
    const prev = merged.get(key)
    if (prev) {
      prev.quantity += item.quantity
    } else {
      merged.set(key, { ...item })
    }
  }

  const resolved: ResolvedCheckoutItem[] = []
  const insufficient: Array<{
    variantId: string
    sku: string
    title: string
    requested: number
    available: number
  }> = []

  for (const item of merged.values()) {
    const byId = Boolean(item.variantId)
    const res = await client.query<ResolvedCheckoutVariant>(
      `SELECT
         pv.id AS variant_id,
         pv.product_id,
         p.title AS product_title,
         pv.title AS variant_title,
         pv.sku,
         COALESCE(pv.thumbnail, p.thumbnail) AS thumbnail,
         pv.weight,
         pv.manage_inventory,
         pv.allow_backorder,
         (
           SELECT pr.amount
           FROM product_variant_price_set pvps
           JOIN price pr ON pr.price_set_id = pvps.price_set_id AND pr.deleted_at IS NULL
           WHERE pvps.variant_id = pv.id AND pvps.deleted_at IS NULL
           ORDER BY CASE WHEN LOWER(pr.currency_code) = 'idr' THEN 0 ELSE 1 END, pr.created_at DESC
           LIMIT 1
         ) AS unit_price,
         pvii.inventory_item_id,
         il.location_id,
         il.stocked_quantity,
         il.reserved_quantity
       FROM product_variant pv
       JOIN product p ON p.id = pv.product_id AND p.deleted_at IS NULL
       LEFT JOIN product_variant_inventory_item pvii
         ON pvii.variant_id = pv.id AND pvii.deleted_at IS NULL
       LEFT JOIN inventory_level il
         ON il.inventory_item_id = pvii.inventory_item_id AND il.deleted_at IS NULL
       WHERE pv.deleted_at IS NULL
         AND ${byId ? "pv.id = $1" : "pv.sku = $1"}
       LIMIT 1`,
      [byId ? item.variantId : item.sku]
    )

    const variant = res.rows[0]
    if (!variant) {
      throw new CheckoutError(
        400,
        "VARIANT_NOT_FOUND",
        `Produk ${item.sku ?? item.variantId ?? ""} tidak ditemukan.`
      )
    }

    const unitPrice = Math.round(Number(variant.unit_price ?? 0))
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new CheckoutError(
        400,
        "INVALID_PRODUCT_PRICE",
        `Harga produk ${variant.product_title} belum tersedia.`
      )
    }

    if (variant.manage_inventory && !variant.allow_backorder) {
      if (!variant.inventory_item_id || !variant.location_id) {
        insufficient.push({
          variantId: variant.variant_id,
          sku: variant.sku ?? "",
          title: variant.product_title,
          requested: item.quantity,
          available: 0,
        })
      } else {
        const levelRes = await client.query<{
          stocked_quantity: string
          reserved_quantity: string
        }>(
          `SELECT stocked_quantity::text, reserved_quantity::text
           FROM inventory_level
           WHERE inventory_item_id = $1 AND location_id = $2 AND deleted_at IS NULL
           FOR UPDATE`,
          [variant.inventory_item_id, variant.location_id]
        )
        const stocked = Number(levelRes.rows[0]?.stocked_quantity ?? 0)
        const reserved = Number(levelRes.rows[0]?.reserved_quantity ?? 0)
        const available = Math.max(0, Math.floor(stocked - reserved))
        if (available < item.quantity) {
          insufficient.push({
            variantId: variant.variant_id,
            sku: variant.sku ?? "",
            title: variant.product_title,
            requested: item.quantity,
            available,
          })
        }
      }
    }

    resolved.push({ item, variant, unitPrice })
  }

  if (insufficient.length > 0) {
    throw new CheckoutError(
      409,
      "INSUFFICIENT_STOCK",
      `Stok tidak mencukupi untuk ${insufficient[0].title} (tersedia ${insufficient[0].available}, diminta ${insufficient[0].requested}).`,
      { items: insufficient }
    )
  }

  return resolved
}

export async function completeServerAuthoritativeCheckout(
  input: CheckoutCompleteInput
): Promise<CheckoutCompleteResult> {
  const client = await getPgPool().connect()
  try {
    await client.query("BEGIN")

    // Serialize checkouts that share an Idempotency-Key (AC-2): a concurrent duplicate waits
    // here until the first commits, then finds its order below instead of creating another.
    // Released automatically at COMMIT/ROLLBACK. DB backstop: idx_interdispo_order_meta_idempotency_key.
    await client.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`, [
      `checkout:${input.idempotencyKey}`,
    ])

    const existing = await findExistingIdempotentOrder(client, input.idempotencyKey)
    if (existing) {
      await client.query("COMMIT")
      return existing
    }

    const resolvedItems = await resolveAndLockItems(client, input.items)

    let subtotal = 0
    let totalWeightGrams = 0
    for (const { item, variant, unitPrice } of resolvedItems) {
      subtotal += unitPrice * item.quantity
      const itemWeight = variant.weight && variant.weight > 0 ? Number(variant.weight) : 250
      totalWeightGrams += itemWeight * item.quantity
    }

    const shippingProvider = getShippingProvider()
    const [ratesResult, areaInfo] = await Promise.all([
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
        r.courier_service_code.toLowerCase() ===
          input.shipping.courierServiceCode.trim().toLowerCase()
    )
    if (!matchedRate) {
      throw new CheckoutError(
        400,
        "INVALID_SHIPPING_METHOD",
        "Layanan pengiriman yang dipilih tidak tersedia untuk area tujuan."
      )
    }

    const shippingFee = Math.max(0, Math.round(matchedRate.price))
    const insuranceFee = input.shipping.insuranceEnabled
      ? Math.max(0, Math.round(matchedRate.insurance_fee))
      : 0

    let orderDiscount = 0
    let shippingDiscount = 0
    let appliedPromoId: string | null = null
    let appliedPromoCode: string | null = null

    if (input.promoCode && input.promoCode.trim()) {
      const promoEval = await validatePromotionCode({
        code: input.promoCode,
        subtotal,
        shippingFee,
      })
      if (!promoEval.is_valid) {
        throw new CheckoutError(
          400,
          "INVALID_PROMO_CODE",
          promoEval.message ?? "Kode promo tidak valid."
        )
      }
      orderDiscount = Math.round(promoEval.order_discount_amount ?? 0)
      shippingDiscount = Math.round(promoEval.shipping_discount_amount ?? 0)
      appliedPromoId = promoEval.promotion?.id ?? null
      appliedPromoCode = promoEval.promotion?.code ?? input.promoCode.trim().toUpperCase()
    }

    const discountAmount = orderDiscount + shippingDiscount
    const grossAmount = Math.max(
      0,
      subtotal - orderDiscount + Math.max(0, shippingFee - shippingDiscount) + insuranceFee
    )

    const paymentMode = getPaymentMode()
    const shippingMode = getShippingMode()
    const persisted = await persistCheckoutOrder(client, {
      input,
      resolvedItems,
      matchedRate,
      area: areaInfo,
      subtotal,
      discountAmount,
      shippingFee,
      insuranceFee,
      grossAmount,
      appliedPromoId,
      appliedPromoCode,
      paymentMode,
      shippingMode,
    })

    await client.query("COMMIT")

    return {
      displayId: persisted.displayId,
      orderId: persisted.orderId,
      guestToken: persisted.guestToken,
      grossAmount,
      subtotal,
      discountAmount,
      shippingFee,
      insuranceFee,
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

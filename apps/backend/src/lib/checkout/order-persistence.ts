import crypto from "crypto"
import { allocateDisplayId } from "./display-id"
import type { BiteshipRateOption, ProviderMode } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { PoolClient } from "pg"
import { hashGuestToken } from "../payments"
import type { CheckoutCompleteInput, CheckoutItemInput } from "./types"
import { buildConsentRecord } from "../compliance/consent"

export interface ResolvedCheckoutVariant {
  variant_id: string
  product_id: string
  product_title: string
  variant_title: string | null
  sku: string | null
  thumbnail: string | null
  weight: number | null
  manage_inventory: boolean
  allow_backorder: boolean
  unit_price: string | number | null
  inventory_item_id: string | null
  location_id: string | null
  stocked_quantity: string | number | null
  reserved_quantity: string | number | null
}

export interface ResolvedCheckoutItem {
  item: CheckoutItemInput
  variant: ResolvedCheckoutVariant
  unitPrice: number
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString("hex")}`
}

function makeRawNumber(val: number): string {
  return JSON.stringify({ value: String(val), precision: 20 })
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  const firstName = parts[0] ?? "Pelanggan"
  const lastName = parts.slice(1).join(" ")
  return { firstName, lastName }
}

async function resolveOrCreateCustomerId(
  client: PoolClient,
  params: {
    customerId?: string | null
    email: string
    firstName: string
    lastName: string
    phone: string
  }
): Promise<string | null> {
  if (params.customerId) {
    return params.customerId
  }

  const normalizedEmail = params.email.trim().toLowerCase()
  if (!normalizedEmail) {
    return null
  }

  const findCustomer = async (): Promise<string | null> => {
    const res = await client.query<{ id: string }>(
      `SELECT id
       FROM customer
       WHERE LOWER(email) = LOWER($1) AND deleted_at IS NULL
       ORDER BY has_account DESC, created_at ASC
       LIMIT 1`,
      [normalizedEmail]
    )
    return res.rows[0]?.id ?? null
  }

  const existingId = await findCustomer()
  if (existingId) {
    return existingId
  }

  const newCustomerId = makeId("cus")
  const inserted = await client.query<{ id: string }>(
    `INSERT INTO customer (
       id, first_name, last_name, email, phone, has_account
     ) VALUES ($1, $2, $3, $4, $5, FALSE)
     ON CONFLICT (email, has_account) WHERE deleted_at IS NULL DO NOTHING
     RETURNING id`,
    [
      newCustomerId,
      params.firstName,
      params.lastName || null,
      normalizedEmail,
      params.phone.trim() || null,
    ]
  )

  if (inserted.rows[0]?.id) {
    return inserted.rows[0].id
  }

  return findCustomer()
}

export async function persistCheckoutOrder(
  client: PoolClient,
  params: {
    input: CheckoutCompleteInput
    resolvedItems: ResolvedCheckoutItem[]
    matchedRate: BiteshipRateOption
    area: { city: string; district: string; province?: string } | null
    subtotal: number
    discountAmount: number
    orderDiscountAmount?: number
    pointsRedeemed?: number
    pointsDiscountAmount?: number
    shippingFee: number
    insuranceFee: number
    grossAmount: number
    appliedPromoId: string | null
    appliedPromoCode: string | null
    paymentMode: ProviderMode
    shippingMode: ProviderMode
  }
): Promise<{
  displayId: string
  orderId: string
  guestToken: string
  expiresAt: string
}> {
  const { input, resolvedItems, matchedRate, area } = params
  const [regionRes, scRes] = await Promise.all([
    client.query<{ id: string }>(
      `SELECT id FROM region WHERE deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`
    ),
    client.query<{ id: string }>(
      `SELECT id FROM sales_channel WHERE deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`
    ),
  ])

  const regionId = regionRes.rows[0]?.id ?? "reg_indonesia"
  const salesChannelId = scRes.rows[0]?.id ?? null
  const orderId = makeId("ord")
  const addressId = makeId("oaddr")
  const shippingMethodId = makeId("osm")
  const orderShippingId = makeId("os")
  const summaryId = makeId("osum")
  const displayId = await allocateDisplayId(client)
  const guestToken = crypto.randomBytes(24).toString("hex")
  const guestTokenHash = hashGuestToken(guestToken)
  const expiresAtDate = new Date(Date.now() + 24 * 60 * 60 * 1000)
  const { firstName, lastName } = splitName(input.customer.name)
  const customerId = await resolveOrCreateCustomerId(client, {
    customerId: input.customerId,
    email: input.customer.email,
    firstName,
    lastName,
    phone: input.customer.phone,
  })

  const city = area?.city || "Indonesia"
  const district = area?.district || ""
  const province = area?.province || ""
  const shippingSummary = [
    input.shipping.streetAddress,
    district,
    city,
    province,
    input.shipping.postalCode,
  ]
    .filter(Boolean)
    .join(", ")

  await client.query(
    `INSERT INTO order_address (
       id, customer_id, first_name, last_name, address_1, address_2,
       city, country_code, province, postal_code, phone, metadata
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'id', $8, $9, $10, $11::jsonb)`,
    [
      addressId,
      customerId,
      firstName,
      lastName || null,
      input.shipping.streetAddress,
      input.shipping.pinpointNote ?? null,
      city,
      province || null,
      input.shipping.postalCode,
      input.customer.phone,
      JSON.stringify({ area_id: input.shipping.areaId, district }),
    ]
  )

  const orderMetadata = {
    display_id: displayId,
    idempotency_key: input.idempotencyKey,
    subtotal: params.subtotal,
    discount_amount: params.discountAmount,
    order_discount_amount: params.orderDiscountAmount ?? params.discountAmount,
    points_redeemed: params.pointsRedeemed ?? 0,
    points_discount_amount: params.pointsDiscountAmount ?? 0,
    shipping_fee: params.shippingFee,
    insurance_fee: params.insuranceFee,
    gross_amount: params.grossAmount,
    customer_name: input.customer.name,
    customer_phone: input.customer.phone,
    shipping_summary: shippingSummary,
    area_id: input.shipping.areaId,
    district,
    city,
    province,
    postal_code: input.shipping.postalCode,
    destination_latitude: input.shipping.destinationLatitude ?? null,
    destination_longitude: input.shipping.destinationLongitude ?? null,
    street_address: input.shipping.streetAddress,
    pinpoint_note: input.shipping.pinpointNote ?? null,
    courier_code: matchedRate.courier_code,
    courier_service_code: matchedRate.courier_service_code,
    courier_name: matchedRate.courier_name,
    service_name: matchedRate.service_name,
    insurance_enabled: input.shipping.insuranceEnabled,
    promo_code: params.appliedPromoCode,
    unboxing_terms_accepted_at: new Date().toISOString(),
    // acceptedTerms is required by the checkout schema; record which policy texts it covered (UU PDP).
    ...(await buildConsentRecord("checkout", client)),
    shipping_status: "awaiting_shipment",
    ...(input.clientIp ? { client_ip: input.clientIp } : {}),
  }

  await client.query(
    `INSERT INTO "order" (
       id, region_id, customer_id, version, sales_channel_id, status,
       is_draft_order, email, currency_code, shipping_address_id, billing_address_id,
       metadata, custom_display_id
     ) VALUES ($1, $2, $3, 1, $4, 'pending', FALSE, $5, 'idr', $6, $6, $7::jsonb, $8)`,
    [
      orderId,
      regionId,
      customerId,
      salesChannelId,
      input.customer.email,
      addressId,
      JSON.stringify(orderMetadata),
      displayId,
    ]
  )

  for (const { item, variant, unitPrice } of resolvedItems) {
    const lineItemId = makeId("oli")
    const orderItemId = makeId("oi")
    const qty = item.quantity

    await client.query(
      `INSERT INTO order_line_item (
         id, title, thumbnail, variant_id, product_id, product_title,
         variant_sku, variant_title, unit_price, raw_unit_price,
         requires_shipping, is_discountable, is_tax_inclusive, is_custom_price, is_giftcard
       ) VALUES ($1, $2, $3, $4, $5, $2, $6, $7, $8, $9::jsonb, TRUE, TRUE, FALSE, FALSE, FALSE)`,
      [
        lineItemId,
        variant.product_title,
        variant.thumbnail,
        variant.variant_id,
        variant.product_id,
        variant.sku,
        variant.variant_title,
        unitPrice,
        makeRawNumber(unitPrice),
      ]
    )

    await client.query(
      `INSERT INTO order_item (
         id, order_id, version, item_id, quantity, raw_quantity,
         fulfilled_quantity, shipped_quantity, return_requested_quantity,
         return_received_quantity, return_dismissed_quantity, written_off_quantity,
         unit_price, raw_unit_price
       ) VALUES ($1, $2, 1, $3, $4, $5::jsonb, 0, 0, 0, 0, 0, 0, $6, $7::jsonb)`,
      [
        orderItemId,
        orderId,
        lineItemId,
        qty,
        makeRawNumber(qty),
        unitPrice,
        makeRawNumber(unitPrice),
      ]
    )

    await client.query(`UPDATE order_line_item SET totals_id = $1 WHERE id = $2`, [
      orderItemId,
      lineItemId,
    ])

    if (variant.manage_inventory && variant.inventory_item_id && variant.location_id) {
      await client.query(
        `UPDATE inventory_level
         SET reserved_quantity = reserved_quantity + $1, updated_at = NOW()
         WHERE inventory_item_id = $2 AND location_id = $3 AND deleted_at IS NULL`,
        [qty, variant.inventory_item_id, variant.location_id]
      )

      await client.query(
        `INSERT INTO reservation_item (
           id, line_item_id, location_id, quantity, raw_quantity,
           inventory_item_id, allow_backorder, description
         ) VALUES ($1, $2, $3, $4, $5::jsonb, $6, FALSE, $7)`,
        [
          makeId("resitem"),
          lineItemId,
          variant.location_id,
          qty,
          makeRawNumber(qty),
          variant.inventory_item_id,
          `Order ${displayId}`,
        ]
      )
    }
  }

  await client.query(
    `INSERT INTO order_shipping_method (id, name, amount, raw_amount, is_tax_inclusive, is_custom_amount, data)
     VALUES ($1, $2, $3, $4::jsonb, FALSE, TRUE, $5::jsonb)`,
    [
      shippingMethodId,
      `${matchedRate.courier_name} - ${matchedRate.service_name}`,
      params.shippingFee,
      makeRawNumber(params.shippingFee),
      JSON.stringify({
        courier_code: matchedRate.courier_code,
        courier_service_code: matchedRate.courier_service_code,
        insurance_fee: params.insuranceFee,
      }),
    ]
  )

  await client.query(
    `INSERT INTO order_shipping (id, order_id, version, shipping_method_id)
     VALUES ($1, $2, 1, $3)`,
    [orderShippingId, orderId, shippingMethodId]
  )

  await client.query(
    `INSERT INTO order_summary (id, order_id, version, totals)
     VALUES ($1, $2, 1, $3::jsonb)`,
    [
      summaryId,
      orderId,
      JSON.stringify({
        item_subtotal: params.subtotal,
        subtotal: params.subtotal,
        discount_total: params.discountAmount + (params.pointsDiscountAmount ?? 0),
        shipping_subtotal: params.shippingFee,
        insurance_fee: params.insuranceFee,
        total: params.grossAmount,
      }),
    ]
  )

  if (params.appliedPromoId) {
    await client.query(
      `UPDATE promotion SET used = COALESCE(used, 0) + 1, updated_at = NOW() WHERE id = $1`,
      [params.appliedPromoId]
    )
  }

  await client.query(
    `INSERT INTO interdispo_order_meta (
       order_id, display_id, guest_token_hash, customer_contact,
       payment_status, payment_mode, shipping_mode, expires_at, idempotency_key,
       points_redeemed, points_discount_amount
     ) VALUES ($1, $2, $3, $4, 'awaiting_method', $5, $6, $7, $8, $9, $10)`,
    [
      orderId,
      displayId,
      guestTokenHash,
      input.customer.phone || input.customer.email,
      params.paymentMode,
      params.shippingMode,
      expiresAtDate,
      input.idempotencyKey,
      params.pointsRedeemed ?? 0,
      params.pointsDiscountAmount ?? 0,
    ]
  )

  return {
    displayId,
    orderId,
    guestToken,
    expiresAt: expiresAtDate.toISOString(),
  }
}

import type {
  BiteshipShipmentDestinationSnapshot,
  BiteshipShipmentRecord,
  BiteshipTrackingEvent,
  ProviderMode,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { syncMedusaOrderFulfillment } from "./medusa-order-sync"
import { enqueueOrderShipmentDispatchedEmail } from "../notifications/email-outbox-service"
import {
  type CreateShipmentItemInput,
  type ShipmentDbRow,
  getNextSimulatedStatus,
  getShippingMode,
  getShippingProvider,
  mapShipmentRow,
  normalizeBiteshipStatus,
  processBiteshipWebhook,
  resolveWarehouseOrigin,
} from "../providers/biteship"
import {
  type AdminShippingCounts,
  type AdminShippingItem,
  type AdminShippingListResponse,
  CheckoutError,
} from "./types"
import { safeError } from "../safe-error"

interface AdminShippingJoinedRow {
  order_id: string
  display_id: string
  payment_status: string
  order_created_at: Date | string
  order_updated_at: Date | string
  order_metadata: Record<string, unknown> | null
  addr_first_name: string | null
  addr_last_name: string | null
  addr_phone: string | null
  addr_address_1: string | null
  addr_address_2: string | null
  addr_city: string | null
  addr_province: string | null
  addr_postal_code: string | null
  addr_metadata: Record<string, unknown> | null
  item_count: string | number
  shipment_id: string | null
  shipment_provider_mode: ProviderMode | null
  biteship_order_id: string | null
  waybill_id: string | null
  shipment_courier_code: string | null
  shipment_courier_service_code: string | null
  shipment_courier_name: string | null
  shipment_service_name: string | null
  shipment_shipping_fee: string | number | null
  shipment_insurance_fee: string | number | null
  shipment_status: string | null
  shipment_area_id: string | null
  shipment_destination_snapshot: BiteshipShipmentDestinationSnapshot | null
  shipment_tracking_history: BiteshipTrackingEvent[] | null
  shipment_delivered_at: Date | string | null
  shipment_created_at: Date | string | null
  shipment_updated_at: Date | string | null
  label_printed_at: Date | string | null
  label_print_count: number | null
}

function toIso(val: Date | string | null | undefined): string {
  if (!val) return new Date().toISOString()
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString()
}

function mapJoinedToAdminItem(row: AdminShippingJoinedRow): AdminShippingItem {
  const meta = row.order_metadata ?? {}
  const addrMeta = row.addr_metadata ?? {}
  const fallbackName = [row.addr_first_name, row.addr_last_name].filter(Boolean).join(" ").trim()
  const destination: BiteshipShipmentDestinationSnapshot = row.shipment_destination_snapshot ?? {
    recipientName: fallbackName || (typeof meta.customer_name === "string" ? meta.customer_name : "Pelanggan"),
    recipientPhone: row.addr_phone || (typeof meta.customer_phone === "string" ? meta.customer_phone : ""),
    streetAddress: row.addr_address_1 || (typeof meta.street_address === "string" ? meta.street_address : ""),
    city: row.addr_city || (typeof meta.city === "string" ? meta.city : ""),
    district:
      typeof addrMeta.district === "string"
        ? addrMeta.district
        : typeof meta.district === "string"
          ? meta.district
          : "",
    province: row.addr_province || (typeof meta.province === "string" ? meta.province : ""),
    postalCode: row.addr_postal_code || (typeof meta.postal_code === "string" ? meta.postal_code : ""),
    pinpointNote: row.addr_address_2 || (typeof meta.pinpoint_note === "string" ? meta.pinpoint_note : null),
  }

  return {
    id: row.shipment_id ?? row.order_id,
    shipment_id: row.shipment_id,
    order_id: row.order_id,
    display_id: row.display_id,
    provider_mode: row.shipment_provider_mode ?? getShippingMode(),
    biteship_order_id: row.biteship_order_id,
    waybill_id: row.waybill_id,
    courier_code: row.shipment_courier_code ?? (typeof meta.courier_code === "string" ? meta.courier_code : "jne"),
    courier_service_code:
      row.shipment_courier_service_code ??
      (typeof meta.courier_service_code === "string" ? meta.courier_service_code : "reg"),
    courier_name: row.shipment_courier_name ?? (typeof meta.courier_name === "string" ? meta.courier_name : "JNE"),
    service_name: row.shipment_service_name ?? (typeof meta.service_name === "string" ? meta.service_name : "Reguler"),
    shipping_fee: Math.round(Number(row.shipment_shipping_fee ?? meta.shipping_fee ?? 0)),
    insurance_fee: Math.round(Number(row.shipment_insurance_fee ?? meta.insurance_fee ?? 0)),
    status: row.shipment_status ?? "awaiting_shipment",
    payment_status: row.payment_status,
    area_id: row.shipment_area_id ?? (typeof meta.area_id === "string" ? meta.area_id : "area_jkt_cakung"),
    destination_snapshot: destination,
    tracking_history: Array.isArray(row.shipment_tracking_history) ? row.shipment_tracking_history : [],
    delivered_at: row.shipment_delivered_at ? toIso(row.shipment_delivered_at) : null,
    created_at: toIso(row.shipment_created_at ?? row.order_created_at),
    updated_at: toIso(row.shipment_updated_at ?? row.order_updated_at),
    gross_amount: Math.round(Number(meta.gross_amount ?? 0)),
    item_count: Math.max(0, Number(row.item_count ?? 0)),
    label_printed_at: row.label_printed_at ? toIso(row.label_printed_at) : null,
    label_print_count: Math.max(0, Number(row.label_print_count ?? 0)),
  }
}

function isInTransitStatus(status: string): boolean {
  return (
    status === "allocated" ||
    status === "picking_up" ||
    status === "picked" ||
    status === "dropping_off"
  )
}

function matchesStatusFilter(itemStatus: string, filter: string): boolean {
  const f = filter.trim().toLowerCase()
  if (!f || f === "all" || f === "semua") return true
  if (f === "in_transit" || f === "dalam_pengiriman") return isInTransitStatus(itemStatus)
  if (f === "awaiting_shipment" || f === "perlu_resi") return itemStatus === "awaiting_shipment"
  if (f === "confirmed" || f === "menunggu_pickup") return itemStatus === "confirmed"
  if (f === "delivered" || f === "terkirim") return itemStatus === "delivered"
  return itemStatus === f
}

export async function listAdminShipments(params?: {
  status?: string
  q?: string
}): Promise<AdminShippingListResponse> {
  const res = await getPgPool().query<AdminShippingJoinedRow>(
    `SELECT
       m.order_id,
       m.display_id,
       m.payment_status,
       o.created_at AS order_created_at,
       o.updated_at AS order_updated_at,
       o.metadata AS order_metadata,
       oa.first_name AS addr_first_name,
       oa.last_name AS addr_last_name,
       oa.phone AS addr_phone,
       oa.address_1 AS addr_address_1,
       oa.address_2 AS addr_address_2,
       oa.city AS addr_city,
       oa.province AS addr_province,
       oa.postal_code AS addr_postal_code,
       oa.metadata AS addr_metadata,
       COALESCE((
         SELECT SUM(oi.quantity)::int FROM order_item oi WHERE oi.order_id = o.id AND oi.deleted_at IS NULL
       ), 0) AS item_count,
       s.id AS shipment_id,
       s.provider_mode AS shipment_provider_mode,
       s.biteship_order_id,
       s.waybill_id,
       s.courier_code AS shipment_courier_code,
       s.courier_service_code AS shipment_courier_service_code,
       s.courier_name AS shipment_courier_name,
       s.service_name AS shipment_service_name,
       s.shipping_fee AS shipment_shipping_fee,
       s.insurance_fee AS shipment_insurance_fee,
       s.status AS shipment_status,
       s.area_id AS shipment_area_id,
       s.destination_snapshot AS shipment_destination_snapshot,
       s.tracking_history AS shipment_tracking_history,
       s.delivered_at AS shipment_delivered_at,
       s.created_at AS shipment_created_at,
       s.updated_at AS shipment_updated_at,
       s.label_printed_at,
       s.label_print_count
     FROM interdispo_order_meta m
     JOIN "order" o ON o.id = m.order_id AND o.deleted_at IS NULL
     LEFT JOIN order_address oa ON oa.id = o.shipping_address_id AND oa.deleted_at IS NULL
     LEFT JOIN LATERAL (
       SELECT * FROM interdispo_shipments sh
       WHERE sh.order_id = o.id
       ORDER BY sh.created_at DESC
       LIMIT 1
     ) s ON TRUE
     WHERE (m.payment_status = 'settlement' OR s.id IS NOT NULL)
       AND o.status <> 'canceled'
     ORDER BY COALESCE(s.updated_at, o.created_at) DESC`
  )

  const allItems = res.rows.map(mapJoinedToAdminItem)

  const counts: AdminShippingCounts = {
    all: allItems.length,
    awaiting_shipment: allItems.filter((i) => i.status === "awaiting_shipment").length,
    confirmed: allItems.filter((i) => i.status === "confirmed").length,
    in_transit: allItems.filter((i) => isInTransitStatus(i.status)).length,
    delivered: allItems.filter((i) => i.status === "delivered").length,
  }

  const q = (params?.q ?? "").trim().toLowerCase()
  const filtered = allItems.filter((item) => {
    if (params?.status && !matchesStatusFilter(item.status, params.status)) {
      return false
    }
    if (!q) return true
    return (
      item.display_id.toLowerCase().includes(q) ||
      (item.waybill_id ?? "").toLowerCase().includes(q) ||
      item.destination_snapshot.recipientName.toLowerCase().includes(q) ||
      item.destination_snapshot.recipientPhone.toLowerCase().includes(q) ||
      item.courier_name.toLowerCase().includes(q)
    )
  })

  return {
    shipments: filtered,
    counts,
    shippingMode: getShippingMode(),
  }
}

function shipmentRecordToAdminItem(
  s: BiteshipShipmentRecord,
  paymentStatus: string,
  grossAmount: number,
  itemCount: number
): AdminShippingItem {
  return {
    ...s,
    shipment_id: s.id,
    payment_status: paymentStatus,
    gross_amount: grossAmount,
    item_count: itemCount,
  }
}

const inFlightShipmentOrders = new Set<string>()

export async function createAdminShipmentForOrder(
  orderId: string,
  overrides?: { courierCode?: string; courierServiceCode?: string; note?: string }
): Promise<{ shipment: AdminShippingItem; shippingMode: ProviderMode }> {
  if (inFlightShipmentOrders.has(orderId)) {
    throw new CheckoutError(409, "SHIPMENT_IN_PROGRESS", "Permintaan pembuatan resi sedang diproses.")
  }
  inFlightShipmentOrders.add(orderId)
  try {
    return await createAdminShipmentForOrderImpl(orderId, overrides)
  } finally {
    inFlightShipmentOrders.delete(orderId)
  }
}

async function createAdminShipmentForOrderImpl(
  orderId: string,
  overrides?: { courierCode?: string; courierServiceCode?: string; note?: string }
): Promise<{ shipment: AdminShippingItem; shippingMode: ProviderMode }> {
  const pool = getPgPool()
  const orderRes = await pool.query<{
    order_id: string
    display_id: string
    payment_status: string
    metadata: Record<string, unknown> | null
    first_name: string | null
    last_name: string | null
    phone: string | null
    address_1: string | null
    address_2: string | null
    city: string | null
    province: string | null
    postal_code: string | null
    addr_metadata: Record<string, unknown> | null
  }>(
    `SELECT
       m.order_id, m.display_id, m.payment_status, o.metadata,
       oa.first_name, oa.last_name, oa.phone, oa.address_1, oa.address_2,
       oa.city, oa.province, oa.postal_code, oa.metadata AS addr_metadata
     FROM interdispo_order_meta m
     JOIN "order" o ON o.id = m.order_id AND o.deleted_at IS NULL
     LEFT JOIN order_address oa ON oa.id = o.shipping_address_id AND oa.deleted_at IS NULL
     WHERE m.order_id = $1 OR UPPER(m.display_id) = UPPER($1)
     LIMIT 1`,
    [orderId]
  )

  const order = orderRes.rows[0]
  if (!order) {
    throw new CheckoutError(404, "ORDER_NOT_FOUND", `Pesanan ${orderId} tidak ditemukan.`)
  }

  const existingShip = await pool.query<ShipmentDbRow>(
    `SELECT * FROM interdispo_shipments WHERE order_id = $1 AND status <> 'cancelled' LIMIT 1`,
    [order.order_id]
  )
  if (existingShip.rows[0]) {
    throw new CheckoutError(
      409,
      "SHIPMENT_ALREADY_EXISTS",
      `Resi untuk pesanan ${order.display_id} sudah dibuat (${existingShip.rows[0].waybill_id}).`
    )
  }

  const itemsRes = await pool.query<{
    title: string
    variant_sku: string | null
    unit_price: string
    quantity: string
    weight: number | null
  }>(
    `SELECT oli.title, oli.variant_sku, oli.unit_price::text, oi.quantity::text, pv.weight
     FROM order_item oi
     JOIN order_line_item oli ON oli.id = oi.item_id
     LEFT JOIN product_variant pv ON pv.id = oli.variant_id
     WHERE oi.order_id = $1 AND oi.deleted_at IS NULL AND oli.deleted_at IS NULL`,
    [order.order_id]
  )

  const items: CreateShipmentItemInput[] = itemsRes.rows.map((r) => ({
    name: r.title,
    sku: r.variant_sku ?? undefined,
    value: Math.round(Number(r.unit_price)),
    quantity: Math.max(1, Math.round(Number(r.quantity))),
    weightGrams: r.weight && r.weight > 0 ? Number(r.weight) : 250,
  }))

  const meta = order.metadata ?? {}
  const addrMeta = order.addr_metadata ?? {}
  const recipientName =
    [order.first_name, order.last_name].filter(Boolean).join(" ").trim() ||
    (typeof meta.customer_name === "string" ? meta.customer_name : "Pelanggan")
  const destination: BiteshipShipmentDestinationSnapshot = {
    recipientName,
    recipientPhone: order.phone || (typeof meta.customer_phone === "string" ? meta.customer_phone : "08120000000"),
    streetAddress: order.address_1 || (typeof meta.street_address === "string" ? meta.street_address : "-"),
    city: order.city || (typeof meta.city === "string" ? meta.city : "Jakarta"),
    district:
      typeof addrMeta.district === "string"
        ? addrMeta.district
        : typeof meta.district === "string"
          ? meta.district
          : "",
    province: order.province || (typeof meta.province === "string" ? meta.province : "DKI Jakarta"),
    postalCode: order.postal_code || (typeof meta.postal_code === "string" ? meta.postal_code : "10110"),
    pinpointNote: order.address_2 || (typeof meta.pinpoint_note === "string" ? meta.pinpoint_note : null),
  }

  const courierCode = overrides?.courierCode || (typeof meta.courier_code === "string" ? meta.courier_code : "jne")
  const courierServiceCode =
    overrides?.courierServiceCode ||
    (typeof meta.courier_service_code === "string" ? meta.courier_service_code : "reg")
  const courierName = typeof meta.courier_name === "string" ? meta.courier_name : courierCode.toUpperCase()
  const serviceName = typeof meta.service_name === "string" ? meta.service_name : courierServiceCode.toUpperCase()
  const shippingFee = Math.round(Number(meta.shipping_fee ?? 0))
  const insuranceFee = Math.round(Number(meta.insurance_fee ?? 0))
  const areaId = typeof meta.area_id === "string" ? meta.area_id : "area_jkt_cakung"

  const origin = await resolveWarehouseOrigin()
  const provider = getShippingProvider()
  const created = await provider.createShipment({
    orderId: order.order_id,
    displayId: order.display_id,
    courierCode,
    courierServiceCode,
    courierName,
    serviceName,
    shippingFee,
    insuranceFee,
    areaId,
    destination,
    destinationLatitude:
      typeof meta.destination_latitude === "number"
        ? meta.destination_latitude
        : undefined,
    destinationLongitude:
      typeof meta.destination_longitude === "number"
        ? meta.destination_longitude
        : undefined,
    items,
    origin,
    orderNote: overrides?.note ?? `Pesanan ${order.display_id}`,
  })

  await pool.query(
    `UPDATE "order"
     SET metadata = COALESCE(metadata, '{}'::jsonb) || $2::jsonb, updated_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL`,
    [
      order.order_id,
      JSON.stringify({
        shipping_status: created.shipment.status,
        waybill_id: created.waybillId,
      }),
    ]
  )

  await syncMedusaOrderFulfillment(pool, order.order_id, created.shipment.status)

  const shippingMode = getShippingMode()
  if (shippingMode === "mock" && created.waybillId) {
    await enqueueOrderShipmentDispatchedEmail(order.order_id, {
      waybillId: created.waybillId,
      courierName: created.shipment.courier_name,
      courierServiceName: created.shipment.courier_service_code,
    }).catch((err) => {
      console.error("[admin-shipping] Failed to enqueue mock shipment_dispatched email:", safeError(err))
    })
  }

  const itemCount = items.reduce((sum, it) => sum + it.quantity, 0)
  return {
    shipment: shipmentRecordToAdminItem(
      created.shipment,
      order.payment_status,
      Math.round(Number(meta.gross_amount ?? 0)),
      itemCount
    ),
    shippingMode,
  }
}

export async function simulateAdminShipmentStep(
  shipmentOrOrderId: string,
  targetStatus?: string
): Promise<{
  ok: true
  status: string
  shipment: AdminShippingItem
  shippingMode: ProviderMode
}> {
  if (getShippingMode() === "live") {
    throw new CheckoutError(
      403,
      "SIMULATOR_DISABLED_IN_LIVE_MODE",
      "Simulator pengiriman tidak tersedia pada mode produksi."
    )
  }

  const pool = getPgPool()
  const shipRes = await pool.query<ShipmentDbRow>(
    `SELECT * FROM interdispo_shipments
     WHERE id = $1 OR order_id = $1 OR biteship_order_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [shipmentOrOrderId]
  )
  const existing = shipRes.rows[0]
  if (!existing) {
    throw new CheckoutError(
      404,
      "SHIPMENT_NOT_FOUND",
      "Data pengiriman tidak ditemukan. Buat resi terlebih dahulu."
    )
  }

  const nextStatus = targetStatus
    ? normalizeBiteshipStatus(targetStatus)
    : getNextSimulatedStatus(existing.status)

  if (!nextStatus) {
    throw new CheckoutError(
      400,
      "NO_NEXT_STEP",
      `Pengiriman sudah berada pada status akhir (${existing.status}).`
    )
  }

  const webhookResult = await processBiteshipWebhook({
    order_id: existing.biteship_order_id ?? existing.id,
    courier_waybill_id: existing.waybill_id ?? undefined,
    status: nextStatus,
  })

  if (!webhookResult.shipment) {
    throw new CheckoutError(500, "SIMULATE_FAILED", "Gagal memperbarui status pengiriman.")
  }

  const list = await listAdminShipments()
  const matched = list.shipments.find((s) => s.order_id === webhookResult.shipment!.order_id)

  return {
    ok: true,
    status: webhookResult.status,
    shipment:
      matched ??
      shipmentRecordToAdminItem(webhookResult.shipment, "settlement", 0, 1),
    shippingMode: "mock",
  }
}

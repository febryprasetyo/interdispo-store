import { getPgPool } from "../db"
import {
  getShippingMode,
  resolveWarehouseOrigin,
  type ShipmentDbRow,
} from "../providers/biteship"
import {
  resolveLabelBrandLogoUrl,
  resolveLabelCourierLogoUrl,
} from "./shipping-label-logos"

export interface ShippingLabelItem {
  title: string
  sku: string | null
  quantity: number
  weightGrams: number
}

export interface ShippingLabelPayload {
  orderId: string
  displayId: string
  waybillId: string
  referenceId: string
  routingCode: string | null
  trackingId: string | null
  courierCode: string
  courierName: string
  courierLogoUrl: string | null
  brandLogoUrl: string | null
  serviceName: string
  shippingFee: number
  insuranceFee: number
  totalQuantity: number
  totalWeightGrams: number
  origin: {
    contactName: string
    contactPhone: string
    address: string
    postalCode: string
  }
  destination: ShipmentDbRow["destination_snapshot"]
  items: ShippingLabelItem[]
  note: string
  createdAt: string | Date
}

interface BiteshipOrderDetailResponse {
  id?: string
  note?: string
  courier?: {
    waybill_id?: string
    tracking_id?: string
    routing_code?: string
    shipment_fee?: number
    insurance?: { fee?: number }
  }
  items?: Array<{
    name?: string
    description?: string
    quantity?: number
    weight?: number
  }>
}

async function fetchBiteshipOrderDetail(
  biteshipOrderId: string
): Promise<BiteshipOrderDetailResponse | null> {
  const apiKey = (process.env.BITESHIP_API_KEY ?? "").trim()
  if (!apiKey || getShippingMode() !== "live") return null
  try {
    const res = await fetch(
      `https://api.biteship.com/v1/orders/${encodeURIComponent(biteshipOrderId)}`,
      { headers: { Authorization: apiKey } }
    )
    if (!res.ok) return null
    return (await res.json()) as BiteshipOrderDetailResponse
  } catch {
    return null
  }
}

async function mapWithLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let index = 0
  async function worker() {
    while (index < items.length) {
      const current = index++
      results[current] = await fn(items[current])
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker())
  )
  return results
}

/**
 * Builds custom Interdispo shipping label payloads for 1..N orders in batch.
 */
export async function buildShippingLabelsForOrders(
  orderIds: string[]
): Promise<ShippingLabelPayload[]> {
  const cleanedIds = Array.from(
    new Set(orderIds.map((id) => id.trim()).filter(Boolean))
  )
  if (cleanedIds.length === 0) return []

  const pool = getPgPool()
  const [origin, shipsRes] = await Promise.all([
    resolveWarehouseOrigin(),
    pool.query<ShipmentDbRow>(
      `SELECT DISTINCT ON (order_id) *
       FROM interdispo_shipments
       WHERE order_id = ANY($1::text[]) OR id = ANY($1::text[])
       ORDER BY order_id, created_at DESC`,
      [cleanedIds]
    ),
  ])

  const ships = shipsRes.rows
  if (ships.length === 0) return []

  const realOrderIds = ships.map((s) => s.order_id)
  const itemsRes = await pool.query<{
    order_id: string
    title: string
    sku: string | null
    quantity: string | number
    weight: string | number | null
  }>(
    `SELECT oi.order_id, oli.title, COALESCE(oli.variant_sku, pv.sku) AS sku,
            oi.quantity, COALESCE(p.weight, 250) AS weight
     FROM order_item oi
     JOIN order_line_item oli ON oli.id = oi.item_id AND oli.deleted_at IS NULL
     LEFT JOIN product_variant pv ON pv.id = oli.variant_id AND pv.deleted_at IS NULL
     LEFT JOIN product p ON p.id = pv.product_id AND p.deleted_at IS NULL
     WHERE oi.order_id = ANY($1::text[]) AND oi.deleted_at IS NULL`,
    [realOrderIds]
  )

  const itemsByOrder = new Map<string, ShippingLabelItem[]>()
  for (const r of itemsRes.rows) {
    const list = itemsByOrder.get(r.order_id) ?? []
    list.push({
      title: r.title,
      sku: r.sku,
      quantity: Math.max(1, Number(r.quantity) || 1),
      weightGrams: Math.max(50, Number(r.weight) || 250),
    })
    itemsByOrder.set(r.order_id, list)
  }

  return mapWithLimit(ships, 5, async (ship) => {
    const liveDetail = ship.biteship_order_id
      ? await fetchBiteshipOrderDetail(ship.biteship_order_id)
      : null

    const dbItems = itemsByOrder.get(ship.order_id) ?? []
    const items: ShippingLabelItem[] =
      dbItems.length > 0
        ? dbItems
        : (liveDetail?.items ?? []).map((it) => ({
            title: it.name ?? "Produk Medis Interdispo",
            sku: it.description ?? null,
            quantity: Math.max(1, Number(it.quantity) || 1),
            weightGrams: Math.max(50, Number(it.weight) || 250),
          }))

    const totalQuantity = items.reduce((s, it) => s + it.quantity, 0)
    const totalWeightGrams = items.reduce(
      (s, it) => s + it.weightGrams * it.quantity,
      0
    )

    return {
      orderId: ship.order_id,
      displayId: ship.display_id,
      waybillId: liveDetail?.courier?.waybill_id ?? ship.waybill_id ?? "-",
      referenceId: liveDetail?.id ?? ship.biteship_order_id ?? ship.id,
      routingCode: liveDetail?.courier?.routing_code ?? null,
      trackingId: liveDetail?.courier?.tracking_id ?? null,
      courierCode: ship.courier_code,
      courierName: ship.courier_name,
      courierLogoUrl: resolveLabelCourierLogoUrl(ship.courier_code, ship.courier_name),
      brandLogoUrl: resolveLabelBrandLogoUrl(),
      serviceName: ship.service_name,
      shippingFee:
        liveDetail?.courier?.shipment_fee ?? Math.round(Number(ship.shipping_fee)),
      insuranceFee:
        liveDetail?.courier?.insurance?.fee ?? Math.round(Number(ship.insurance_fee)),
      totalQuantity,
      totalWeightGrams,
      origin,
      destination: ship.destination_snapshot,
      items,
      note: liveDetail?.note ?? `Pesanan ${ship.display_id}`,
      createdAt: ship.created_at,
    }
  })
}

/**
 * Marks shipments as printed (sets first printed timestamp and increments print counter).
 */
export async function markLabelsPrinted(orderIds: string[]): Promise<number> {
  const cleanedIds = Array.from(
    new Set(orderIds.map((id) => id.trim()).filter(Boolean))
  )
  if (cleanedIds.length === 0) return 0

  const res = await getPgPool().query(
    `UPDATE interdispo_shipments
     SET label_printed_at = COALESCE(label_printed_at, NOW()),
         label_print_count = COALESCE(label_print_count, 0) + 1,
         updated_at = NOW()
     WHERE order_id = ANY($1::text[]) OR id = ANY($1::text[])`,
    [cleanedIds]
  )
  return res.rowCount ?? 0
}

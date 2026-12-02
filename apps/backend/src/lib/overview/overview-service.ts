import type { AdminOverviewPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getStoreBrandingPolicies } from "../cms/unification-store"
import { getPgPool } from "../db"
import {
  buildDailyTrendSeries,
  computeCategorySalesPercentages,
  mapLowStockRow,
  mapRecentOrderRow,
  mapTopProductRow,
  parseOverviewRangeDays,
} from "./overview-queries"

export async function getAdminOverview(
  rangeParam?: string | null
): Promise<AdminOverviewPayload> {
  const periodDays = parseOverviewRangeDays(rangeParam)
  const brandingPolicies = await getStoreBrandingPolicies()
  const lowStockThreshold = Math.max(
    1,
    Math.round(Number(brandingPolicies.businessRules.lowStockThreshold || 10))
  )

  const pool = getPgPool()
  const sinceDate = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000)

  const [
    kpiOrdersRes,
    pendingReturnsRes,
    lowStockRes,
    dailyTrendRes,
    topProductsRes,
    categorySalesRes,
    recentOrdersRes,
  ] = await Promise.all([
    pool.query<{
      total_revenue: string | null
      total_orders: string
      paid_orders_count: string
      new_orders_count: string
      ready_to_ship_count: string
    }>(
      `SELECT
         COALESCE(SUM(CASE
           WHEN m.payment_status IN ('settlement', 'capture')
           THEN COALESCE((o.metadata->>'gross_amount')::bigint, 0)
           ELSE 0
         END), 0)::text AS total_revenue,
         COUNT(*)::text AS total_orders,
         COUNT(*) FILTER (WHERE m.payment_status IN ('settlement', 'capture'))::text AS paid_orders_count,
         COUNT(*) FILTER (WHERE o.created_at >= NOW() - INTERVAL '24 hours')::text AS new_orders_count,
         COUNT(*) FILTER (
           WHERE m.payment_status IN ('settlement', 'capture')
             AND (s.status IS NULL OR s.status IN ('awaiting_shipment', 'confirmed'))
         )::text AS ready_to_ship_count
       FROM "order" o
       LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
       LEFT JOIN LATERAL (
         SELECT status FROM interdispo_shipments sh
         WHERE sh.order_id = o.id ORDER BY sh.created_at DESC LIMIT 1
       ) s ON TRUE
       WHERE o.deleted_at IS NULL
         AND o.is_draft_order = FALSE
         AND o.created_at >= $1`,
      [sinceDate]
    ),

    pool.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt
       FROM interdispo_return_claims
       WHERE status = 'pending_review'`
    ),

    pool.query<{
      variant_id: string
      product_id: string
      product_title: string
      variant_title: string | null
      sku: string | null
      stocked_quantity: string
      reserved_quantity: string
    }>(
      `SELECT
         pv.id AS variant_id,
         p.id AS product_id,
         p.title AS product_title,
         pv.title AS variant_title,
         pv.sku,
         COALESCE(SUM(il.stocked_quantity), 0)::text AS stocked_quantity,
         COALESCE(SUM(il.reserved_quantity), 0)::text AS reserved_quantity
       FROM product_variant pv
       JOIN product p ON p.id = pv.product_id AND p.deleted_at IS NULL
       JOIN product_variant_inventory_item pvii ON pvii.variant_id = pv.id AND pvii.deleted_at IS NULL
       JOIN inventory_level il ON il.inventory_item_id = pvii.inventory_item_id AND il.deleted_at IS NULL
       WHERE pv.deleted_at IS NULL AND pv.manage_inventory = TRUE
       GROUP BY pv.id, p.id, p.title, pv.title, pv.sku
       HAVING (COALESCE(SUM(il.stocked_quantity), 0) - COALESCE(SUM(il.reserved_quantity), 0)) <= $1
       ORDER BY (COALESCE(SUM(il.stocked_quantity), 0) - COALESCE(SUM(il.reserved_quantity), 0)) ASC
       LIMIT 25`,
      [lowStockThreshold]
    ),

    pool.query<{
      day_key: string
      revenue: string
      orders_count: string
    }>(
      `SELECT
         TO_CHAR(o.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS day_key,
         COALESCE(SUM(CASE
           WHEN m.payment_status IN ('settlement', 'capture')
           THEN COALESCE((o.metadata->>'gross_amount')::bigint, 0)
           ELSE 0
         END), 0)::text AS revenue,
         COUNT(*)::text AS orders_count
       FROM "order" o
       LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
       WHERE o.deleted_at IS NULL
         AND o.is_draft_order = FALSE
         AND o.created_at >= $1
       GROUP BY 1
       ORDER BY 1 ASC`,
      [sinceDate]
    ),

    pool.query<{
      product_id: string
      sku: string | null
      title: string
      category_name: string | null
      nie_akd_akl: string | null
      units_sold: string
      revenue: string
    }>(
      `SELECT
         COALESCE(oli.product_id, oli.id) AS product_id,
         MAX(oli.variant_sku) AS sku,
         MAX(oli.title) AS title,
         MAX(pc.name) AS category_name,
         MAX(COALESCE(p.metadata->>'nie_akd_akl', p.metadata->>'akd_akl', p.metadata->>'nie')) AS nie_akd_akl,
         COALESCE(SUM(oi.quantity), 0)::text AS units_sold,
         COALESCE(SUM(oi.quantity * oli.unit_price), 0)::text AS revenue
       FROM order_item oi
       JOIN "order" o ON o.id = oi.order_id AND o.deleted_at IS NULL AND o.is_draft_order = FALSE
       JOIN order_line_item oli ON oli.id = oi.item_id AND oli.deleted_at IS NULL
       LEFT JOIN product p ON p.id = oli.product_id AND p.deleted_at IS NULL
       LEFT JOIN product_category_product pcp ON pcp.product_id = p.id
       LEFT JOIN product_category pc ON pc.id = pcp.product_category_id AND pc.deleted_at IS NULL
       WHERE oi.deleted_at IS NULL AND o.created_at >= $1
       GROUP BY COALESCE(oli.product_id, oli.id)
       ORDER BY SUM(oi.quantity * oli.unit_price) DESC
       LIMIT 10`,
      [sinceDate]
    ),

    pool.query<{
      category_name: string | null
      revenue: string
      orders_count: string
    }>(
      `SELECT
         COALESCE(pc.name, 'Perlengkapan Medis Lainnya') AS category_name,
         COALESCE(SUM(oi.quantity * oli.unit_price), 0)::text AS revenue,
         COUNT(DISTINCT o.id)::text AS orders_count
       FROM order_item oi
       JOIN "order" o ON o.id = oi.order_id AND o.deleted_at IS NULL AND o.is_draft_order = FALSE
       JOIN order_line_item oli ON oli.id = oi.item_id AND oli.deleted_at IS NULL
       LEFT JOIN product_category_product pcp ON pcp.product_id = oli.product_id
       LEFT JOIN product_category pc ON pc.id = pcp.product_category_id AND pc.deleted_at IS NULL
       WHERE oi.deleted_at IS NULL AND o.created_at >= $1
       GROUP BY 1
       ORDER BY SUM(oi.quantity * oli.unit_price) DESC
       LIMIT 8`,
      [sinceDate]
    ),

    pool.query<{
      order_id: string
      display_id: string
      created_at: Date | string
      customer_name: string | null
      customer_phone: string | null
      primary_item_title: string | null
      item_count: string
      payment_method: string | null
      payment_status: string | null
      courier_name: string | null
      waybill_id: string | null
      shipping_status: string | null
      gross_amount: string | null
    }>(
      `SELECT
         o.id AS order_id,
         COALESCE(m.display_id, o.custom_display_id, o.display_id::text) AS display_id,
         o.created_at,
         COALESCE(NULLIF(TRIM(CONCAT(oa.first_name, ' ', oa.last_name)), ''), o.metadata->>'customer_name') AS customer_name,
         COALESCE(oa.phone, o.metadata->>'customer_phone', m.customer_contact) AS customer_phone,
         first_item.title AS primary_item_title,
         COALESCE(item_agg.item_count, 1)::text AS item_count,
         COALESCE(pa.channel, 'QRIS / VA') AS payment_method,
         COALESCE(m.payment_status, pa.transaction_status, 'awaiting_method') AS payment_status,
         COALESCE(s.courier_name, o.metadata->>'courier_name') AS courier_name,
         s.waybill_id,
         COALESCE(s.status, o.metadata->>'shipping_status', 'awaiting_shipment') AS shipping_status,
         COALESCE((o.metadata->>'gross_amount')::bigint, 0)::text AS gross_amount
       FROM "order" o
       LEFT JOIN interdispo_order_meta m ON m.order_id = o.id
       LEFT JOIN order_address oa ON oa.id = o.shipping_address_id AND oa.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT channel, transaction_status
         FROM interdispo_payment_attempts pa
         WHERE pa.order_id = o.id
         ORDER BY pa.attempt_no DESC
         LIMIT 1
       ) pa ON TRUE
       LEFT JOIN LATERAL (
         SELECT courier_name, waybill_id, status
         FROM interdispo_shipments sh
         WHERE sh.order_id = o.id
         ORDER BY sh.created_at DESC
         LIMIT 1
       ) s ON TRUE
       LEFT JOIN LATERAL (
         SELECT oli.title
         FROM order_item oi
         JOIN order_line_item oli ON oli.id = oi.item_id
         WHERE oi.order_id = o.id AND oi.deleted_at IS NULL AND oli.deleted_at IS NULL
         LIMIT 1
       ) first_item ON TRUE
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(oi.quantity), 1) AS item_count
         FROM order_item oi
         WHERE oi.order_id = o.id AND oi.deleted_at IS NULL
       ) item_agg ON TRUE
       WHERE o.deleted_at IS NULL AND o.is_draft_order = FALSE
       ORDER BY o.created_at DESC
       LIMIT 10`
    ),
  ])

  const kpiRow = kpiOrdersRes.rows[0]
  const totalRevenue = Math.round(Number(kpiRow?.total_revenue ?? 0))
  const totalOrders = Math.round(Number(kpiRow?.total_orders ?? 0))
  const paidOrdersCount = Math.round(Number(kpiRow?.paid_orders_count ?? 0))
  const newOrdersCount = Math.round(Number(kpiRow?.new_orders_count ?? 0))
  const readyToShipCount = Math.round(Number(kpiRow?.ready_to_ship_count ?? 0))
  const pendingReturnsCount = Math.round(Number(pendingReturnsRes.rows[0]?.cnt ?? 0))
  const lowStockItems = lowStockRes.rows.map(mapLowStockRow)
  const averageOrderValue =
    paidOrdersCount > 0 ? Math.round(totalRevenue / paidOrdersCount) : 0

  return {
    generatedAt: new Date().toISOString(),
    periodDays,
    lowStockThreshold,
    kpis: {
      totalRevenue,
      totalOrders,
      newOrdersCount,
      readyToShipCount,
      pendingReturnsCount,
      lowStockCount: lowStockItems.length,
      paidOrdersCount,
      averageOrderValue,
    },
    dailyTrend: buildDailyTrendSeries(periodDays, dailyTrendRes.rows),
    lowStockItems,
    topProducts: topProductsRes.rows.map(mapTopProductRow),
    categorySales: computeCategorySalesPercentages(categorySalesRes.rows),
    recentOrders: recentOrdersRes.rows.map(mapRecentOrderRow),
  }
}

import crypto from "crypto"
import type {
  ReturnClaimItem,
  ReturnClaimRecord,
  ReturnClaimStatus,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getStoreBrandingPolicies } from "../cms/unification-store"
import { getPgPool } from "../db"
import { applyReturnClaimRefund } from "../loyalty"
import { safeError } from "../safe-error"
import { verifyReturnOrderOwnership } from "./order-auth"
import {
  type AdminReturnListCounts,
  type AdminReturnListResponse,
  type AdminReturnUpdateInput,
  type CreateReturnClaimInput,
  ReturnsError,
} from "./types"

interface ReturnClaimDbRow {
  id: string
  order_id: string
  display_id: string
  customer_id: string | null
  customer_name: string
  customer_contact: string
  reason: string
  description: string
  unboxing_video_url: string
  photo_urls: unknown
  items: unknown
  refund_amount: string | number
  status: ReturnClaimStatus
  reviewer_email: string | null
  review_note: string | null
  reviewed_at: Date | string | null
  created_at: Date | string
  updated_at: Date | string
}

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString()
}

export function mapReturnClaimRow(row: ReturnClaimDbRow): ReturnClaimRecord {
  return {
    id: row.id,
    order_id: row.order_id,
    display_id: row.display_id,
    customer_id: row.customer_id,
    customer_name: row.customer_name,
    customer_contact: row.customer_contact,
    reason: row.reason,
    description: row.description,
    unboxing_video_url: row.unboxing_video_url,
    photo_urls: Array.isArray(row.photo_urls) ? (row.photo_urls as string[]) : [],
    items: Array.isArray(row.items) ? (row.items as ReturnClaimItem[]) : [],
    refund_amount: Math.round(Number(row.refund_amount ?? 0)),
    status: row.status,
    reviewer_email: row.reviewer_email,
    review_note: row.review_note,
    reviewed_at: row.reviewed_at ? toIso(row.reviewed_at) : null,
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  }
}

export function isWithinReturnWindow(
  deliveredAt: Date | string | null,
  windowHours: number,
  nowMs = Date.now()
): boolean {
  if (!deliveredAt) return false
  const deliveredMs = new Date(deliveredAt).getTime()
  if (!Number.isFinite(deliveredMs)) return false
  return nowMs - deliveredMs <= windowHours * 60 * 60 * 1000
}

export async function createReturnClaim(
  input: CreateReturnClaimInput,
  customerId: string | null
): Promise<ReturnClaimRecord> {
  if (!input.reason?.trim() || !input.description?.trim() || !input.unboxingVideoUrl?.trim()) {
    throw new ReturnsError(
      400,
      "INVALID_RETURN_INPUT",
      "Alasan klaim, deskripsi, dan URL video unboxing wajib diisi."
    )
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new ReturnsError(
      400,
      "EMPTY_RETURN_ITEMS",
      "Pilih minimal satu produk yang akan diretur."
    )
  }

  const order = await verifyReturnOrderOwnership(input.displayId, {
    customerId,
    guestToken: input.guestToken,
    contact: input.contact,
  })

  if (order.shipmentStatus !== "delivered") {
    throw new ReturnsError(
      400,
      "ORDER_NOT_DELIVERED",
      "Klaim retur hanya dapat diajukan setelah pesanan berstatus terkirim."
    )
  }

  const brandingPolicies = await getStoreBrandingPolicies()
  const windowHours = brandingPolicies.businessRules.returnClaimWindowHours || 72
  if (!isWithinReturnWindow(order.deliveredAt, windowHours)) {
    throw new ReturnsError(
      400,
      "RETURN_WINDOW_EXPIRED",
      `Batas waktu pengajuan klaim retur (${windowHours} jam setelah terkirim) telah berakhir.`
    )
  }

  const pool = getPgPool()
  const lineItemsRes = await pool.query<{
    title: string
    variant_sku: string | null
    quantity: string
    unit_price: string
  }>(
    `SELECT oli.title, oli.variant_sku, oi.quantity::text, oli.unit_price::text
     FROM order_item oi
     JOIN order_line_item oli ON oli.id = oi.item_id
     WHERE oi.order_id = $1 AND oi.deleted_at IS NULL AND oli.deleted_at IS NULL`,
    [order.orderId]
  )

  const orderItemsBySku = new Map<
    string,
    { title: string; maxQty: number; unitPrice: number }
  >()
  for (const li of lineItemsRes.rows) {
    const skuKey = (li.variant_sku || li.title).trim().toLowerCase()
    const maxQty = Math.max(1, Math.round(Number(li.quantity)))
    const unitPrice = Math.round(Number(li.unit_price))
    orderItemsBySku.set(skuKey, { title: li.title, maxQty, unitPrice })
  }

  const normalizedItems: ReturnClaimItem[] = []
  let computedRefund = 0

  for (const reqItem of input.items) {
    const skuRaw = (reqItem.sku || "").trim()
    const qty = Math.max(1, Math.round(Number(reqItem.quantity || 1)))
    const matched = orderItemsBySku.get(skuRaw.toLowerCase())
    if (!matched) {
      throw new ReturnsError(
        400,
        "INVALID_RETURN_ITEM",
        `Produk dengan SKU "${skuRaw}" tidak ditemukan pada pesanan ${order.displayId}.`
      )
    }
    const clampedQty = Math.min(qty, matched.maxQty)
    computedRefund += clampedQty * matched.unitPrice
    normalizedItems.push({
      sku: skuRaw,
      title: reqItem.title?.trim() || matched.title,
      quantity: clampedQty,
      unit_price: matched.unitPrice,
      batch_number: reqItem.batch_number ?? null,
    })
  }

  const claimId = `ret_${crypto.randomBytes(10).toString("hex")}`
  const photoUrls = Array.isArray(input.photoUrls)
    ? input.photoUrls.filter((u): u is string => typeof u === "string" && u.trim().length > 0)
    : []

  const ins = await pool.query<ReturnClaimDbRow>(
    `INSERT INTO interdispo_return_claims (
       id, order_id, display_id, customer_id, customer_name, customer_contact,
       reason, description, unboxing_video_url, photo_urls, items, refund_amount, status
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, $12, 'pending_review')
     RETURNING *`,
    [
      claimId,
      order.orderId,
      order.displayId,
      customerId ?? order.customerId,
      order.customerName,
      order.customerContact,
      input.reason.trim(),
      input.description.trim(),
      input.unboxingVideoUrl.trim(),
      JSON.stringify(photoUrls),
      JSON.stringify(normalizedItems),
      computedRefund,
    ]
  )

  return mapReturnClaimRow(ins.rows[0])
}

export async function listAdminReturnClaims(params: {
  status?: string
  q?: string
}): Promise<AdminReturnListResponse> {
  const pool = getPgPool()
  const [countsRes, listRes] = await Promise.all([
    pool.query<{ status: ReturnClaimStatus; cnt: string }>(
      `SELECT status, COUNT(*)::text AS cnt
       FROM interdispo_return_claims
       GROUP BY status`
    ),
    (() => {
      const conditions: string[] = []
      const values: unknown[] = []

      const status = (params.status ?? "").trim()
      if (status && status !== "all") {
        values.push(status)
        conditions.push(`status = $${values.length}`)
      }

      const q = (params.q ?? "").trim()
      if (q) {
        values.push(`%${q.toLowerCase()}%`)
        const idx = values.length
        conditions.push(
          `(LOWER(display_id) LIKE $${idx} OR LOWER(customer_name) LIKE $${idx} OR LOWER(customer_contact) LIKE $${idx} OR LOWER(reason) LIKE $${idx})`
        )
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : ""
      return pool.query<ReturnClaimDbRow>(
        `SELECT * FROM interdispo_return_claims ${whereSql} ORDER BY created_at DESC LIMIT 200`,
        values
      )
    })(),
  ])

  const counts: AdminReturnListCounts = {
    all: 0,
    pending_review: 0,
    approved: 0,
    rejected: 0,
    refunded: 0,
  }
  for (const row of countsRes.rows) {
    const n = Number(row.cnt) || 0
    counts.all += n
    if (row.status in counts) {
      counts[row.status] = n
    }
  }

  return {
    claims: listRes.rows.map(mapReturnClaimRow),
    counts,
  }
}

export async function getAdminReturnClaim(
  claimId: string
): Promise<ReturnClaimRecord> {
  const id = (claimId ?? "").trim()
  if (!id) {
    throw new ReturnsError(400, "INVALID_RETURN_ID", "ID klaim retur tidak valid.")
  }

  const pool = getPgPool()
  const res = await pool.query<ReturnClaimDbRow>(
    `SELECT * FROM interdispo_return_claims WHERE id = $1 LIMIT 1`,
    [id]
  )

  if (!res.rows[0]) {
    throw new ReturnsError(404, "RETURN_CLAIM_NOT_FOUND", "Klaim retur tidak ditemukan.")
  }

  return mapReturnClaimRow(res.rows[0])
}

export async function updateAdminReturnClaim(
  claimId: string,
  input: AdminReturnUpdateInput,
  reviewerActorId: string | null
): Promise<ReturnClaimRecord> {
  const allowedStatuses = new Set(["approved", "rejected", "refunded"])
  if (!allowedStatuses.has(input.status)) {
    throw new ReturnsError(
      400,
      "INVALID_RETURN_STATUS",
      "Status retur harus berupa approved, rejected, atau refunded."
    )
  }

  const pool = getPgPool()
  let reviewerEmail: string | null = reviewerActorId
  if (reviewerActorId) {
    const userRes = await pool.query<{ email: string | null }>(
      `SELECT email FROM "user" WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
      [reviewerActorId]
    )
    if (userRes.rows[0]?.email) {
      reviewerEmail = userRes.rows[0].email
    }
  }

  const hasRefundAmount =
    typeof input.refundAmount === "number" &&
    Number.isFinite(input.refundAmount) &&
    input.refundAmount >= 0

  const upd = await pool.query<ReturnClaimDbRow>(
    `UPDATE interdispo_return_claims
     SET status = $2,
         review_note = COALESCE($3, review_note),
         refund_amount = COALESCE($4, refund_amount),
         reviewer_email = $5,
         reviewed_at = NOW(),
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      claimId,
      input.status,
      input.reviewNote !== undefined ? input.reviewNote.trim() : null,
      hasRefundAmount ? Math.round(input.refundAmount!) : null,
      reviewerEmail,
    ]
  )

  if (!upd.rows[0]) {
    throw new ReturnsError(404, "RETURN_CLAIM_NOT_FOUND", "Klaim retur tidak ditemukan.")
  }

  if (input.status === "refunded") {
    // Poin Dispo: take back points for the refunded share; the points-maintenance job retries.
    await applyReturnClaimRefund(claimId).catch((err) => {
      console.error("[returns] Failed to take back points for refund:", safeError(err))
    })
  }

  return mapReturnClaimRow(upd.rows[0])
}

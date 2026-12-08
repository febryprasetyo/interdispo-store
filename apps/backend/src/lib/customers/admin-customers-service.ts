import crypto from "crypto"
import type {
  AdminCustomerAddressItem,
  AdminCustomerCounts,
  AdminCustomerDetailPayload,
  AdminCustomerGroupRef,
  AdminCustomerListItem,
  AdminCustomerOrderSummary,
  AdminCustomersListResponse,
  AdminCustomerUpdateInput,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { listCustomerAddresses } from "../account/address-service"
import { getPgPool } from "../db"
import { formatCustomersCsv } from "./customer-csv"
import {
  CUSTOMER_LIST_SQL,
  CUSTOMER_ORDERS_SQL,
  type CustomerAggRow,
  type CustomerGroupMemberRow,
  type CustomerOrderRow,
  getMetaString,
  mapClaimRow,
  mapCustomerListItem,
  matchesCustomerFilter,
  normalizeSegment,
  PAID_ORDER_STATUSES,
  toIso,
} from "./customer-mappers"
import { AdminCustomerError, type AdminCustomerListQuery } from "./types"

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

async function loadFilteredAdminCustomers(query: AdminCustomerListQuery): Promise<{
  filtered: AdminCustomerListItem[]
  counts: AdminCustomerCounts
  groups: AdminCustomerGroupRef[]
}> {
  const pool = getPgPool()
  const [customersRes, groupsRes, membershipsRes] = await Promise.all([
    pool.query<CustomerAggRow>(CUSTOMER_LIST_SQL),
    pool.query<AdminCustomerGroupRef>(
      `SELECT id, name FROM customer_group WHERE deleted_at IS NULL ORDER BY name ASC`
    ),
    pool.query<CustomerGroupMemberRow>(
      `SELECT cgc.customer_id, cg.id, cg.name
       FROM customer_group_customer cgc
       JOIN customer_group cg ON cg.id = cgc.customer_group_id
       WHERE cgc.deleted_at IS NULL AND cg.deleted_at IS NULL
       ORDER BY cg.name ASC`
    ),
  ])

  const groupMap = new Map<string, AdminCustomerGroupRef[]>()
  for (const row of membershipsRes.rows) {
    const list = groupMap.get(row.customer_id) ?? []
    list.push({ id: row.id, name: row.name })
    groupMap.set(row.customer_id, list)
  }

  const allCustomers = customersRes.rows.map((row) =>
    mapCustomerListItem(row, groupMap.get(row.id) ?? [])
  )

  const cutoffMs = Date.now() - THIRTY_DAYS_MS
  const counts: AdminCustomerCounts = {
    all: allCustomers.length,
    members: allCustomers.filter((c) => c.has_account).length,
    guests: allCustomers.filter((c) => !c.has_account).length,
    suspended: allCustomers.filter((c) => c.account_status === "suspended").length,
    active_30d: allCustomers.filter((c) => {
      if (!c.last_order_at) return false
      const ms = new Date(c.last_order_at).getTime()
      return Number.isFinite(ms) && ms >= cutoffMs
    }).length,
  }

  const segment = normalizeSegment(query.segment)
  const groupId = (query.group_id ?? "").trim()
  const q = (query.q ?? "").trim().toLowerCase()

  return {
    filtered: allCustomers.filter((item) => matchesCustomerFilter(item, segment, groupId, q)),
    counts,
    groups: groupsRes.rows,
  }
}

/**
 * Lists store customers (Members & Guests) with KPI counts, segment/group filtering, and pagination.
 */
export async function listAdminCustomers(
  query: AdminCustomerListQuery = {}
): Promise<AdminCustomersListResponse> {
  const { filtered, counts, groups } = await loadFilteredAdminCustomers(query)
  const limitRaw = Number(query.limit ?? 50)
  const offsetRaw = Number(query.offset ?? 0)
  const limit = Number.isFinite(limitRaw) ? Math.min(200, Math.max(1, Math.floor(limitRaw))) : 50
  const offset = Number.isFinite(offsetRaw) ? Math.max(0, Math.floor(offsetRaw)) : 0

  return {
    customers: filtered.slice(offset, offset + limit),
    counts,
    groups,
    total: filtered.length,
  }
}

/**
 * Retrieves full profile, addresses, order history, and return claims for one customer.
 */
export async function getAdminCustomerDetail(
  customerId: string
): Promise<AdminCustomerDetailPayload> {
  const id = customerId.trim()
  if (!id) {
    throw new AdminCustomerError(400, "INVALID_CUSTOMER_ID", "ID pelanggan wajib diisi.")
  }

  const pool = getPgPool()
  const custRes = await pool.query<{
    id: string
    company_name: string | null
    first_name: string | null
    last_name: string | null
    email: string | null
    phone: string | null
    has_account: boolean
    metadata: Record<string, unknown> | null
    created_at: Date | string
  }>(
    `SELECT id, company_name, first_name, last_name, email, phone, has_account, metadata, created_at
     FROM customer
     WHERE id = $1 AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  )

  const cust = custRes.rows[0]
  if (!cust) {
    throw new AdminCustomerError(404, "CUSTOMER_NOT_FOUND", "Pelanggan tidak ditemukan.")
  }

  const [availableGroupsRes, customerGroupsRes, addresses, ordersRes, claimsRes] =
    await Promise.all([
      pool.query<AdminCustomerGroupRef>(
        `SELECT id, name FROM customer_group WHERE deleted_at IS NULL ORDER BY name ASC`
      ),
      pool.query<AdminCustomerGroupRef>(
        `SELECT cg.id, cg.name
         FROM customer_group_customer cgc
         JOIN customer_group cg ON cg.id = cgc.customer_group_id
         WHERE cgc.customer_id = $1 AND cgc.deleted_at IS NULL AND cg.deleted_at IS NULL
         ORDER BY cg.name ASC`,
        [id]
      ),
      listCustomerAddresses(id),
      pool.query<CustomerOrderRow>(CUSTOMER_ORDERS_SQL, [id]),
      pool.query<Record<string, unknown>>(
        `SELECT id, order_id, display_id, customer_id, customer_name, customer_contact,
                reason, description, unboxing_video_url, photo_urls, items,
                refund_amount, status, reviewer_email, review_note, reviewed_at,
                created_at, updated_at
         FROM interdispo_return_claims
         WHERE customer_id = $1
         ORDER BY created_at DESC`,
        [id]
      ),
    ])

  const orders: AdminCustomerOrderSummary[] = ordersRes.rows.map((r) => ({
    order_id: r.order_id,
    display_id: r.display_id,
    order_status: r.order_status,
    payment_status: r.payment_status,
    shipping_status: r.shipping_status,
    gross_amount: Math.max(0, Math.round(Number(r.gross_amount ?? 0))),
    item_count: Math.max(0, Number(r.item_count ?? 0)),
    courier_name: r.courier_name ?? null,
    waybill_id: r.waybill_id ?? null,
    created_at: toIso(r.created_at),
  }))

  const paidOrders = orders.filter((o) => PAID_ORDER_STATUSES.has(o.payment_status.toLowerCase()))
  const totalSpent = paidOrders.reduce((sum, o) => sum + o.gross_amount, 0)
  const returnClaims = claimsRes.rows.map(mapClaimRow)
  const mappedAddresses: AdminCustomerAddressItem[] = addresses.map((addr) => ({
    ...addr,
    pinpoint_note: addr.pinpoint_note ?? null,
  }))

  const meta = cust.metadata ?? {}
  const baseItem = mapCustomerListItem(
    {
      ...cust,
      orders_count: orders.length,
      paid_orders_count: paidOrders.length,
      total_spent: totalSpent,
      addresses_count: mappedAddresses.length,
      last_order_at: orders[0]?.created_at ?? null,
    },
    customerGroupsRes.rows
  )

  return {
    ...baseItem,
    company_name: cust.company_name ?? null,
    admin_notes: getMetaString(meta, "admin_notes"),
    suspended_at: getMetaString(meta, "suspended_at"),
    suspended_reason: getMetaString(meta, "suspended_reason"),
    available_groups: availableGroupsRes.rows,
    addresses: mappedAddresses,
    orders,
    return_claims: returnClaims,
    return_claims_count: returnClaims.length,
  }
}

/**
 * Updates customer profile fields, internal admin notes, account status, and group memberships atomically.
 */
export async function updateAdminCustomer(
  customerId: string,
  input: AdminCustomerUpdateInput,
  actorEmail: string
): Promise<AdminCustomerDetailPayload> {
  const id = customerId.trim()
  if (!id) {
    throw new AdminCustomerError(400, "INVALID_CUSTOMER_ID", "ID pelanggan wajib diisi.")
  }

  if (
    input.account_status !== undefined &&
    input.account_status !== "active" &&
    input.account_status !== "suspended"
  ) {
    throw new AdminCustomerError(
      400,
      "INVALID_ACCOUNT_STATUS",
      "Status akun tidak valid. Gunakan 'active' atau 'suspended'."
    )
  }

  const normalizedGroupIds =
    input.group_ids !== undefined
      ? Array.from(
          new Set(
            (Array.isArray(input.group_ids) ? input.group_ids : [])
              .map((g) => (typeof g === "string" ? g.trim() : ""))
              .filter(Boolean)
          )
        )
      : undefined

  const pool = getPgPool()
  const client = await pool.connect()
  try {
    await client.query("BEGIN")

    const existingRes = await client.query<{
      id: string
      first_name: string | null
      last_name: string | null
      phone: string | null
      metadata: Record<string, unknown> | null
    }>(
      `SELECT id, first_name, last_name, phone, metadata
       FROM customer
       WHERE id = $1 AND deleted_at IS NULL
       FOR UPDATE`,
      [id]
    )

    const existing = existingRes.rows[0]
    if (!existing) {
      throw new AdminCustomerError(404, "CUSTOMER_NOT_FOUND", "Pelanggan tidak ditemukan.")
    }

    if (normalizedGroupIds && normalizedGroupIds.length > 0) {
      const validGroups = await client.query<{ id: string }>(
        `SELECT id FROM customer_group WHERE id = ANY($1::text[]) AND deleted_at IS NULL`,
        [normalizedGroupIds]
      )
      if (validGroups.rows.length !== normalizedGroupIds.length) {
        throw new AdminCustomerError(
          400,
          "INVALID_CUSTOMER_GROUP",
          "Satu atau lebih grup pelanggan tidak ditemukan."
        )
      }
    }

    const nextFirstName =
      input.first_name !== undefined ? input.first_name?.trim() || null : existing.first_name
    const nextLastName =
      input.last_name !== undefined ? input.last_name?.trim() || null : existing.last_name
    const nextPhone =
      input.phone !== undefined ? input.phone?.trim() || null : existing.phone

    const nextMeta: Record<string, unknown> = { ...(existing.metadata ?? {}) }
    if (input.admin_notes !== undefined) {
      nextMeta.admin_notes = input.admin_notes?.trim() || null
    }
    if (input.account_status !== undefined) {
      nextMeta.account_status = input.account_status
      if (input.account_status === "suspended") {
        nextMeta.suspended_at =
          typeof nextMeta.suspended_at === "string" && nextMeta.suspended_at
            ? nextMeta.suspended_at
            : new Date().toISOString()
        if (input.suspended_reason !== undefined) {
          nextMeta.suspended_reason = input.suspended_reason?.trim() || null
        }
      } else {
        nextMeta.suspended_at = null
        nextMeta.suspended_reason = null
      }
    } else if (input.suspended_reason !== undefined && nextMeta.account_status === "suspended") {
      nextMeta.suspended_reason = input.suspended_reason?.trim() || null
    }
    nextMeta.updated_by_admin = actorEmail.trim() || "admin"

    await client.query(
      `UPDATE customer
       SET first_name = $1, last_name = $2, phone = $3, metadata = $4::jsonb, updated_at = NOW()
       WHERE id = $5`,
      [nextFirstName, nextLastName, nextPhone, JSON.stringify(nextMeta), id]
    )

    if (normalizedGroupIds !== undefined) {
      if (normalizedGroupIds.length === 0) {
        await client.query(
          `UPDATE customer_group_customer SET deleted_at = NOW(), updated_at = NOW()
           WHERE customer_id = $1 AND deleted_at IS NULL`,
          [id]
        )
      } else {
        await client.query(
          `UPDATE customer_group_customer SET deleted_at = NOW(), updated_at = NOW()
           WHERE customer_id = $1 AND deleted_at IS NULL AND NOT (customer_group_id = ANY($2::text[]))`,
          [id, normalizedGroupIds]
        )
        const currentRes = await client.query<{ customer_group_id: string }>(
          `SELECT customer_group_id FROM customer_group_customer
           WHERE customer_id = $1 AND deleted_at IS NULL`,
          [id]
        )
        const currentSet = new Set(currentRes.rows.map((r) => r.customer_group_id))
        for (const groupId of normalizedGroupIds) {
          if (currentSet.has(groupId)) continue
          await client.query(
            `INSERT INTO customer_group_customer (id, customer_id, customer_group_id, created_by, created_at, updated_at)
             VALUES ($1, $2, $3, $4, NOW(), NOW())`,
            [
              `cgc_${crypto.randomBytes(10).toString("hex")}`,
              id,
              groupId,
              actorEmail.trim() || "admin",
            ]
          )
        }
      }
    }

    await client.query("COMMIT")
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }

  return getAdminCustomerDetail(id)
}

/**
 * Exports filtered store customers to a UTF-8 BOM CSV string safe against formula injection.
 */
export async function exportAdminCustomersCsv(
  query: AdminCustomerListQuery = {}
): Promise<string> {
  const { filtered } = await loadFilteredAdminCustomers(query)
  return formatCustomersCsv(filtered)
}

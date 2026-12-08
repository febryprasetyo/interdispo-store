import type { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { getPgPool } from "../lib/db"

/**
 * Deterministic QA fixtures for SANDBOX (QA A10), applied on top of the golden snapshot by
 * infra/scripts/sandbox-reset.sh. Idempotent: running it twice gives the same state.
 *
 *   docker exec -w /app/apps/backend interdispo-backend npx medusa exec ./src/scripts/seed-sandbox-fixtures.ts
 *
 * - Stock: three catalog SKUs pinned to 0 / 1 / 1000 available (see STOCK_FIXTURES).
 * - Promotions: QA-* codes covering active, minimum spend, expired, not started, quota used up, draft.
 * - Admin roles: reports which RBAC roles have an account (accounts come from the snapshot).
 */

export const STOCK_FIXTURES: Array<{ sku: string; available: number; purpose: string }> = [
  { sku: "IDP-WND-009", available: 0, purpose: "stok habis: tombol beli nonaktif, checkout ditolak 409" },
  { sku: "IDP-WND-007", available: 1, purpose: "stok 1: race dua pembeli, sisa 0 setelah 1 order" },
  { sku: "IDP-WND-003", available: 1000, purpose: "stok banyak: alur checkout normal" },
]

const DAY_MS = 24 * 60 * 60 * 1000

interface PromoFixture {
  code: string
  purpose: string
  status: "active" | "draft"
  method: { type: "percentage" | "fixed"; value: number }
  campaign: { name: string; identifier: string; startsInDays?: number; endsInDays?: number }
  limit?: number
  used?: number
  minSubtotal?: number
}

export const PROMO_FIXTURES: PromoFixture[] = [
  { code: "QA-AKTIF10", purpose: "aktif, diskon 10%", status: "active", method: { type: "percentage", value: 10 }, campaign: { name: "QA Aktif", identifier: "qa-aktif" } },
  { code: "QA-MIN100K", purpose: "aktif, potong Rp25.000 min. belanja Rp100.000", status: "active", method: { type: "fixed", value: 25000 }, minSubtotal: 100000, campaign: { name: "QA Minimal Belanja", identifier: "qa-min-belanja" } },
  { code: "QA-KEDALUWARSA", purpose: "kampanye berakhir kemarin", status: "active", method: { type: "percentage", value: 15 }, campaign: { name: "QA Kedaluwarsa", identifier: "qa-kedaluwarsa", startsInDays: -30, endsInDays: -1 } },
  { code: "QA-BELUM-MULAI", purpose: "kampanye mulai 30 hari lagi", status: "active", method: { type: "percentage", value: 15 }, campaign: { name: "QA Belum Mulai", identifier: "qa-belum-mulai", startsInDays: 30 } },
  { code: "QA-KUOTA-HABIS", purpose: "kuota 1, sudah terpakai 1", status: "active", method: { type: "percentage", value: 20 }, limit: 1, used: 1, campaign: { name: "QA Kuota Habis", identifier: "qa-kuota-habis" } },
  { code: "QA-DRAFT", purpose: "status draft (tidak aktif)", status: "draft", method: { type: "percentage", value: 50 }, campaign: { name: "QA Draft", identifier: "qa-draft" } },
]

export const RBAC_ROLES = ["super_admin", "admin_cs", "warehouse_staff"] as const

/** Refuses anything that is not a sandbox database. */
export function assertSandbox(env: NodeJS.ProcessEnv = process.env): void {
  const url = env.DIRECT_DATABASE_URL || env.DATABASE_URL || ""
  const dbName = url.split("?")[0].split("/").pop() ?? ""
  if (env.APP_ENVIRONMENT === "production" || /production/i.test(dbName) || !/sandbox/i.test(dbName)) {
    throw new Error(`seed-sandbox-fixtures only runs against a sandbox database (got "${dbName}", APP_ENVIRONMENT=${env.APP_ENVIRONMENT ?? ""}).`)
  }
}

async function applyStock(): Promise<void> {
  const db = getPgPool()
  for (const f of STOCK_FIXTURES) {
    const { rowCount } = await db.query(
      `UPDATE inventory_level il
       SET stocked_quantity = $2, reserved_quantity = 0, updated_at = NOW()
       FROM inventory_item ii
       WHERE ii.id = il.inventory_item_id AND ii.sku = $1 AND ii.deleted_at IS NULL AND il.deleted_at IS NULL`,
      [f.sku, f.available]
    )
    await db.query(
      `UPDATE product_variant SET manage_inventory = TRUE, allow_backorder = FALSE, updated_at = NOW()
       WHERE sku = $1 AND deleted_at IS NULL`,
      [f.sku]
    )
    if (!rowCount) throw new Error(`stock fixture: no inventory level for SKU ${f.sku} (catalog changed? update STOCK_FIXTURES)`)
    console.info(`[fixtures] stock ${f.sku} = ${f.available} (${f.purpose})`)
  }
}

async function applyPromotions(container: ExecArgs["container"]): Promise<void> {
  const promotionService = container.resolve(Modules.PROMOTION)
  const codes = PROMO_FIXTURES.map((p) => p.code)
  const existing = await promotionService.listPromotions({ code: codes })
  if (existing.length) await promotionService.deletePromotions(existing.map((p) => p.id))
  const campaigns = await promotionService.listCampaigns({ campaign_identifier: PROMO_FIXTURES.map((p) => p.campaign.identifier) })
  if (campaigns.length) await promotionService.deleteCampaigns(campaigns.map((c) => c.id))

  const now = Date.now()
  const db = getPgPool()
  for (const f of PROMO_FIXTURES) {
    const [created] = await promotionService.createPromotions([
      {
        code: f.code,
        type: "standard",
        status: f.status,
        is_automatic: false,
        limit: f.limit ?? null,
        application_method: {
          type: f.method.type,
          target_type: "order",
          value: f.method.value,
          ...(f.method.type === "fixed" ? { currency_code: "idr" } : {}),
        },
        campaign: {
          name: f.campaign.name,
          campaign_identifier: f.campaign.identifier,
          starts_at: f.campaign.startsInDays !== undefined ? new Date(now + f.campaign.startsInDays * DAY_MS) : null,
          ends_at: f.campaign.endsInDays !== undefined ? new Date(now + f.campaign.endsInDays * DAY_MS) : null,
        },
      },
    ])
    await db.query(
      `UPDATE promotion SET used = $2, metadata = $3::jsonb, updated_at = NOW() WHERE id = $1`,
      [
        created.id,
        f.used ?? 0,
        JSON.stringify({ qa_fixture: true, description: f.purpose, ...(f.minSubtotal ? { min_subtotal: f.minSubtotal } : {}) }),
      ]
    )
    console.info(`[fixtures] promo ${f.code} (${f.purpose})`)
  }
}

async function reportRoles(): Promise<void> {
  const { rows } = await getPgPool().query<{ role: string; n: string }>(
    `SELECT metadata->'interdispo_access'->>'role' AS role, COUNT(*)::text AS n
     FROM "user" WHERE deleted_at IS NULL GROUP BY 1`
  )
  const byRole = new Map(rows.map((r) => [r.role, Number(r.n)]))
  for (const role of RBAC_ROLES) {
    const n = byRole.get(role) ?? 0
    console.info(`[fixtures] admin role ${role}: ${n} account(s)${n === 0 ? "  <-- MISSING: run seed-rbac-demo-users" : ""}`)
  }
}

export default async function seedSandboxFixtures({ container }: ExecArgs): Promise<void> {
  assertSandbox()
  await applyStock()
  await applyPromotions(container)
  await reportRoles()
  console.info("[fixtures] done")
}

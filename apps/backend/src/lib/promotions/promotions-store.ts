import type {
  PromotionApplicationMethod,
  PromotionPublicItem,
  PromotionValidationResult,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { evaluatePromotion } from "./evaluator"
import type { PromotionDbRow, PromotionRuleDbRow } from "./types"

function toNumberOrNull(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null
  const num = Number(val)
  return Number.isFinite(num) ? num : null
}

function toIsoOrNull(val: string | Date | null | undefined): string | null {
  if (!val) return null
  const d = val instanceof Date ? val : new Date(val)
  return Number.isFinite(d.getTime()) ? d.toISOString() : null
}

function extractMinSubtotal(
  metadata: Record<string, unknown> | null,
  rules: PromotionRuleDbRow[]
): number | null {
  const metaMin = metadata?.min_subtotal
  if (typeof metaMin === "number" && Number.isFinite(metaMin) && metaMin > 0) {
    return metaMin
  }
  if (typeof metaMin === "string" && Number.isFinite(Number(metaMin)) && Number(metaMin) > 0) {
    return Number(metaMin)
  }
  for (const r of rules) {
    const attr = r.attribute.toLowerCase()
    if (
      (attr === "subtotal" || attr === "item_total" || attr === "min_subtotal") &&
      (r.operator === "gte" || r.operator === "gt")
    ) {
      const parsed = Number(r.value)
      if (Number.isFinite(parsed) && parsed > 0) {
        return r.operator === "gt" ? parsed + 1 : parsed
      }
    }
  }
  return null
}

function mapRowToPromotion(row: PromotionDbRow, rules: PromotionRuleDbRow[]): PromotionPublicItem {
  const methodType = row.method_type === "percentage" ? "percentage" : "fixed"
  const targetType =
    row.target_type === "shipping" || row.target_type === "shipping_methods"
      ? "shipping"
      : row.target_type === "items"
        ? "items"
        : "order"
  const allocation =
    row.allocation === "each" || row.allocation === "across" ? row.allocation : null

  const applicationMethod: PromotionApplicationMethod = {
    type: methodType,
    value: Number(row.method_value ?? 0),
    target_type: targetType,
    allocation,
    max_quantity: row.max_quantity ?? null,
    min_subtotal: extractMinSubtotal(row.metadata, rules),
  }

  const budgetLimit = toNumberOrNull(row.budget_limit) ?? row.limit
  const budgetUsed = toNumberOrNull(row.budget_used) ?? row.used ?? 0

  const metaTitle = typeof row.metadata?.title === "string" ? row.metadata.title : null
  const metaDesc = typeof row.metadata?.description === "string" ? row.metadata.description : null

  return {
    id: row.id,
    code: row.code,
    type: row.type === "buyget" ? "buyget" : "standard",
    title: metaTitle || row.campaign_name || row.code,
    description: metaDesc || row.campaign_description || null,
    application_method: applicationMethod,
    is_active: row.status === "active",
    starts_at: toIsoOrNull(row.starts_at),
    ends_at: toIsoOrNull(row.ends_at),
    budget_limit: budgetLimit,
    budget_used: budgetUsed,
  }
}

const PROMOTION_BASE_SQL = `
  SELECT
    p.id,
    p.code,
    p.type,
    p.status,
    p.is_automatic,
    p."limit",
    p.used,
    p.metadata,
    pam.type AS method_type,
    pam.value AS method_value,
    pam.target_type,
    pam.allocation,
    pam.max_quantity,
    pc.name AS campaign_name,
    pc.description AS campaign_description,
    pc.starts_at,
    pc.ends_at,
    pcb."limit" AS budget_limit,
    pcb.used AS budget_used
  FROM promotion p
  LEFT JOIN promotion_application_method pam
    ON pam.promotion_id = p.id AND pam.deleted_at IS NULL
  LEFT JOIN promotion_campaign pc
    ON pc.id = p.campaign_id AND pc.deleted_at IS NULL
  LEFT JOIN promotion_campaign_budget pcb
    ON pcb.campaign_id = pc.id AND pcb.deleted_at IS NULL
  WHERE p.deleted_at IS NULL
`

async function fetchRulesByPromotionIds(ids: string[]): Promise<Map<string, PromotionRuleDbRow[]>> {
  const map = new Map<string, PromotionRuleDbRow[]>()
  if (ids.length === 0) return map
  const res = await getPgPool().query<PromotionRuleDbRow>(
    `SELECT ppr.promotion_id, pr.attribute, pr.operator, prv.value
     FROM promotion_promotion_rule ppr
     JOIN promotion_rule pr ON pr.id = ppr.promotion_rule_id AND pr.deleted_at IS NULL
     JOIN promotion_rule_value prv ON prv.promotion_rule_id = pr.id AND prv.deleted_at IS NULL
     WHERE ppr.promotion_id = ANY($1::text[])`,
    [ids]
  )
  for (const row of res.rows) {
    const list = map.get(row.promotion_id) ?? []
    list.push(row)
    map.set(row.promotion_id, list)
  }
  return map
}

/**
 * Lists all active, within-schedule, within-budget public voucher promotions from Medusa DB.
 */
export async function listActivePublicPromotions(): Promise<PromotionPublicItem[]> {
  const res = await getPgPool().query<PromotionDbRow>(
    `${PROMOTION_BASE_SQL}
      AND p.status = 'active'
      AND p.is_automatic = FALSE
      AND COALESCE(TRIM(p.code), '') <> ''
      AND (pc.starts_at IS NULL OR pc.starts_at <= NOW())
      AND (pc.ends_at IS NULL OR pc.ends_at >= NOW())
      AND (p."limit" IS NULL OR p.used < p."limit")
      AND (pcb."limit" IS NULL OR pcb.used < pcb."limit")
     ORDER BY p.created_at DESC`
  )
  const ids = res.rows.map((r) => r.id)
  const rulesMap = await fetchRulesByPromotionIds(ids)
  return res.rows.map((row) => mapRowToPromotion(row, rulesMap.get(row.id) ?? []))
}

/**
 * Looks up a promotion by code (case-insensitive) and evaluates it server-side.
 */
export async function validatePromotionCode(params: {
  code: string
  subtotal: number
  shippingFee?: number
}): Promise<PromotionValidationResult> {
  const normalizedCode = params.code.trim().toUpperCase()
  if (!normalizedCode) {
    return { is_valid: false, message: "Kode promo wajib diisi.", discount_amount: 0 }
  }

  const res = await getPgPool().query<PromotionDbRow>(
    `${PROMOTION_BASE_SQL}
      AND UPPER(p.code) = $1
     LIMIT 1`,
    [normalizedCode]
  )

  const row = res.rows[0]
  if (!row) {
    return { is_valid: false, message: "Kode promo tidak ditemukan.", discount_amount: 0 }
  }

  const rulesMap = await fetchRulesByPromotionIds([row.id])
  const promo = mapRowToPromotion(row, rulesMap.get(row.id) ?? [])
  return evaluatePromotion(promo, {
    subtotal: params.subtotal,
    shippingFee: params.shippingFee,
  })
}

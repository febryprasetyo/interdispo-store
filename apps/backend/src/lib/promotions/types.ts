import type { PromotionApplicationMethod, PromotionPublicItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }

export interface PromotionDbRow {
  id: string
  code: string
  type: string
  status: string
  is_automatic: boolean
  limit: number | null
  used: number
  metadata: Record<string, unknown> | null
  method_type: string | null
  method_value: string | number | null
  target_type: string | null
  allocation: string | null
  max_quantity: number | null
  campaign_name: string | null
  campaign_description: string | null
  starts_at: string | Date | null
  ends_at: string | Date | null
  budget_limit: string | number | null
  budget_used: string | number | null
}

export interface PromotionRuleDbRow {
  promotion_id: string
  attribute: string
  operator: string
  value: string
}

export interface EvaluatePromotionInput {
  subtotal: number
  shippingFee?: number
  now?: Date
}

export type MappedPromotion = PromotionPublicItem & {
  _raw?: PromotionApplicationMethod
}

import type { LoyaltySettings } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getStoreBrandingPolicies } from "../cms/unification-store"
import { DEFAULT_LOYALTY_SETTINGS, DEFAULT_RETURN_CLAIM_WINDOW_HOURS } from "./constants"

export interface LoyaltyRuntimeConfig {
  settings: LoyaltySettings
  returnClaimWindowHours: number
  /** Customer-facing program name (CMS `policies.loyaltyPointsLabel`). */
  programLabel?: string
}

/** Reads the program parameters and the return window from CMS Store Settings. */
export async function getLoyaltyConfig(): Promise<LoyaltyRuntimeConfig> {
  const policies = await getStoreBrandingPolicies()
  const rules = policies.businessRules
  return {
    settings: { ...DEFAULT_LOYALTY_SETTINGS, ...(rules.loyalty ?? {}) },
    returnClaimWindowHours:
      Math.round(Number(rules.returnClaimWindowHours)) || DEFAULT_RETURN_CLAIM_WINDOW_HOURS,
    programLabel: policies.policies?.loyaltyPointsLabel || undefined,
  }
}

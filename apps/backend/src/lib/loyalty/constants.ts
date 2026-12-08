import type { LoyaltySettings } from "@interdispo/shared-types" with { "resolution-mode": "import" }

/** Program defaults (decided 2026-12-08, SDD §2.2). CMS values override these. */
export const DEFAULT_LOYALTY_SETTINGS: LoyaltySettings = {
  pointsEnabled: true,
  earnRupiahPerPoint: 10000,
  pointValueRupiah: 100,
  minRedeemPoints: 50,
  maxRedeemPercent: 50,
  expiryMonths: 12,
}

export const DEFAULT_RETURN_CLAIM_WINDOW_HOURS = 72

/** Return claims in these states hold a pending earn back from activating. */
export const OPEN_RETURN_CLAIM_STATUSES = ["pending_review", "approved"] as const

/** Clawback reason for a full Midtrans refund of the order payment. */
export const PAYMENT_REFUND_REASON = "payment_refund"

export const returnClaimReason = (claimId: string) => `return:${claimId}`

export const EXPIRING_SOON_DAYS = 30

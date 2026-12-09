/**
 * Poin Dispo (loyalty points) contracts shared by backend and storefront.
 * Design: docs/superpowers/specs/2026-12-08-loyalty-points-sdd.md
 */

export type PointsEntryType =
  | "earn"
  | "redeem"
  | "redeem_reversal"
  | "clawback"
  | "expire"
  | "adjust"
  | "opening"

export type PointsEntryStatus = "pending" | "active" | "void"

/** Program parameters, stored under CMS `businessRules.loyalty`. */
export interface LoyaltySettings {
  pointsEnabled: boolean
  /** Product spend (Rupiah) needed for 1 point. */
  earnRupiahPerPoint: number
  /** Discount value of 1 point (Rupiah) when redeemed. */
  pointValueRupiah: number
  /** Minimum points per redemption. */
  minRedeemPoints: number
  /** Max share of the product subtotal (after promo) payable with points, 1–100. */
  maxRedeemPercent: number
  /** Months an activated point stays valid; 0 = never expires. */
  expiryMonths: number
}

export interface PointsSummary {
  activeBalance: number
  pendingBalance: number
  /** Active points expiring in the next 30 days (earliest batch first). */
  expiringSoon: { points: number; expiresAt: string } | null
  earnRupiahPerPoint: number
  pointValueRupiah: number
  pointsEnabled: boolean
  /** Redemption rules, shown on the account Points tab. */
  minRedeemPoints?: number
  maxRedeemPercent?: number
  /** 0 = points never expire. */
  expiryMonths?: number
}

export interface PointsLedgerEntry {
  id: string
  entryType: PointsEntryType
  status: PointsEntryStatus
  points: number
  orderDisplayId: string | null
  reason: string | null
  /** Pending earn: when it is expected to activate (null until the parcel is delivered). */
  activatesAt: string | null
  expiresAt: string | null
  createdAt: string
  /** Who wrote the entry ('system' or an admin email); only in Admin responses. */
  createdBy?: string | null
}

export interface PointsHistoryPage {
  entries: PointsLedgerEntry[]
  hasMore: boolean
}

/** Points earned by one order, shown on the order detail. */
export interface OrderPointsEarned {
  points: number
  status: PointsEntryStatus
}

export type PointsRedeemBlockReason =
  | "disabled"
  | "not_logged_in"
  | "below_minimum"
  | "negative_balance"

/** What the signed-in customer can use on the current cart (POST checkout/points-quote). */
export interface CheckoutPointsQuote {
  activeBalance: number
  /** Most points usable on this cart (0 when blocked). */
  usablePoints: number
  /** Rupiah value of `usablePoints`. */
  discountAmount: number
  pointValueRupiah: number
  minRedeemPoints: number
  maxRedeemPercent: number
  reasonIfZero: PointsRedeemBlockReason | null
}

/** Admin customer detail: balance card plus lifetime totals. */
export interface AdminCustomerPoints extends PointsSummary {
  lifetimeEarned: number
  lifetimeRedeemed: number
}

/** POST /admin/interdispo/customers/:id/points/adjust */
export interface AdminPointsAdjustInput {
  /** Positive adds active points, negative removes them (never below the active balance). */
  points: number
  reason: string
}

/** GET /admin/interdispo/loyalty/overview — program KPIs. */
export interface LoyaltyOverview {
  pointsEnabled: boolean
  pointValueRupiah: number
  /** Active points customers can still spend (sum of positive balances). */
  outstandingActivePoints: number
  outstandingValueRupiah: number
  pendingPoints: number
  membersWithBalance: number
  /** Net points used at checkout this calendar month (after returns). */
  redeemedThisMonth: number
  expiredThisMonth: number
}

/** Points on one order, shown in the Admin order detail. */
export interface AdminOrderPoints {
  earned: OrderPointsEarned | null
  redeemed: number
  discountAmount: number
}

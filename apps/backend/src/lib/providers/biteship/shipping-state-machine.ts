import type { BiteshipShipmentStatus } from "./types"

const PROGRESSIVE_RANK: Partial<Record<BiteshipShipmentStatus, number>> = {
  confirmed: 1,
  allocated: 2,
  picking_up: 3,
  picked: 4,
  dropping_off: 5,
  delivered: 6,
}

/**
 * Enforces a monotonic progression for Biteship shipment webhook statuses so late or
 * out-of-order deliveries (e.g. 'picked' arriving after 'delivered') never regress
 * shipment/order state. 'returned' and 'cancelled' are final; 'delivered' may only
 * transition to 'returned'.
 */
export function isAllowedShippingTransition(
  current: BiteshipShipmentStatus,
  next: BiteshipShipmentStatus
): boolean {
  if (current === next) {
    return true
  }
  if (current === "returned" || current === "cancelled") {
    return false
  }
  if (current === "delivered") {
    return next === "returned"
  }
  if (next === "returned" || next === "cancelled") {
    return true
  }

  const currentRank = PROGRESSIVE_RANK[current] ?? 0
  const nextRank = PROGRESSIVE_RANK[next] ?? 0
  return nextRank >= currentRank
}

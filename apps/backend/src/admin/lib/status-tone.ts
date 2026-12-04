/**
 * Status -> badge tone mapping shared by every admin page (TDD §3.5).
 * Pure functions; render with `AdminStatusBadge`.
 */

export type AdminStatusTone = "success" | "warning" | "danger" | "info" | "neutral"

type ToneMap = Record<string, AdminStatusTone>

function lookup(map: ToneMap, status: string | null | undefined): AdminStatusTone {
  const key = (status ?? "").trim().toLowerCase()
  return map[key] ?? "neutral"
}

/** Medusa order.status */
const ORDER: ToneMap = {
  completed: "success",
  pending: "warning",
  requires_action: "danger",
  canceled: "danger",
  draft: "neutral",
  archived: "neutral",
}

/** Medusa payment_status + Midtrans transaction_status */
const PAYMENT: ToneMap = {
  captured: "success",
  settlement: "success",
  capture: "success",
  authorized: "info",
  partially_authorized: "info",
  partially_captured: "info",
  not_paid: "warning",
  awaiting: "warning",
  pending: "warning",
  awaiting_method: "warning",
  requires_action: "danger",
  canceled: "danger",
  cancel: "danger",
  expire: "danger",
  expired: "danger",
  deny: "danger",
  failure: "danger",
  refunded: "neutral",
  partially_refunded: "neutral",
}

/** Medusa fulfillment_status + Biteship shipment status */
const FULFILLMENT: ToneMap = {
  not_fulfilled: "warning",
  partially_fulfilled: "info",
  fulfilled: "info",
  partially_shipped: "info",
  shipped: "info",
  partially_delivered: "info",
  delivered: "success",
  canceled: "danger",
  awaiting_shipment: "warning",
  confirmed: "info",
  allocated: "info",
  picking_up: "info",
  picked: "success",
  dropping_off: "success",
  returned: "danger",
  cancelled: "danger",
}

/** Medusa return.status + Interdispo unboxing claim status */
const RETURN: ToneMap = {
  requested: "warning",
  pending_review: "warning",
  received: "info",
  partially_received: "info",
  approved: "info",
  refunded: "success",
  rejected: "danger",
  canceled: "danger",
}

export function orderStatusTone(status: string | null | undefined): AdminStatusTone {
  return lookup(ORDER, status)
}

export function paymentStatusTone(status: string | null | undefined): AdminStatusTone {
  return lookup(PAYMENT, status)
}

export function fulfillmentStatusTone(status: string | null | undefined): AdminStatusTone {
  return lookup(FULFILLMENT, status)
}

export function returnStatusTone(status: string | null | undefined): AdminStatusTone {
  return lookup(RETURN, status)
}

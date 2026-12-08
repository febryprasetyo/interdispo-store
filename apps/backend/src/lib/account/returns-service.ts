import type {
  CustomerAccountReturnsResponse,
  CustomerEligibleReturnOrder,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { mapReturnClaimRow } from "../returns/returns-service"
import { listCustomerOrders } from "./orders-service"

/**
 * Lists return claims and delivered orders still eligible for a return claim for a customer.
 */
export async function listCustomerReturnClaims(
  customerId: string
): Promise<CustomerAccountReturnsResponse> {
  const pool = getPgPool()
  const [claimsRes, orders] = await Promise.all([
    pool.query<Parameters<typeof mapReturnClaimRow>[0]>(
      `SELECT DISTINCT c.*
       FROM interdispo_return_claims c
       LEFT JOIN "order" o ON o.id = c.order_id AND o.deleted_at IS NULL
       WHERE c.customer_id = $1 OR o.customer_id = $1
       ORDER BY c.created_at DESC`,
      [customerId]
    ),
    listCustomerOrders(customerId),
  ])

  const claims = claimsRes.rows.map(mapReturnClaimRow)
  const activeClaimOrderIds = new Set(
    claims.filter((claim) => claim.status !== "rejected").map((claim) => claim.order_id)
  )

  const eligible_orders: CustomerEligibleReturnOrder[] = orders
    .filter(
      (order) =>
        order.returnEligible &&
        Boolean(order.deliveredAt) &&
        !activeClaimOrderIds.has(order.orderId)
    )
    .map((order) => {
      const deliveredMs = new Date(order.deliveredAt as string).getTime()
      const deadlineMs = deliveredMs + order.returnClaimWindowHours * 60 * 60 * 1000
      return {
        order_id: order.orderId,
        display_id: order.displayId,
        delivered_at: order.deliveredAt as string,
        return_deadline_at: new Date(deadlineMs).toISOString(),
        items: order.items.map((item) => ({
          sku: item.sku || item.title,
          title: item.title,
          quantity: item.quantity,
        })),
      }
    })

  return {
    claims,
    eligible_orders,
  }
}

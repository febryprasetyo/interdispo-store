import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  listOrderAlerts,
  normalizeAlertsSince,
  type OrderAlertKind,
} from "../../../../lib/checkout/order-alerts-service"
import { getUserEffectiveAccess } from "../../../../lib/rbac-store"
import { safeError } from "../../../../lib/safe-error"

/**
 * GET /admin/interdispo/order-alerts?since=<ISO>
 * Polled by the admin sound notifier. Without `since` it only returns the server clock to start
 * from. Order staff hear new and paid orders; shipping-only staff hear paid orders (ready to pack).
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const actorId = (req as unknown as { auth_context?: { actor_id?: string } }).auth_context
      ?.actor_id
    const record = actorId ? await getUserEffectiveAccess(actorId) : null
    const permissions = record?.access.permissions
    const kinds: OrderAlertKind[] = []
    if (permissions?.["module.orders"]) kinds.push("new_order", "paid")
    else if (permissions?.["module.shipping"]) kinds.push("paid")

    const result = await listOrderAlerts({
      since: normalizeAlertsSince(req.query.since),
      kinds,
    })
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(result)
  } catch (err) {
    console.error("[admin/interdispo/order-alerts] GET error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "ORDER_ALERTS_ERROR",
      message: "Gagal memuat notifikasi pesanan.",
    })
  }
}

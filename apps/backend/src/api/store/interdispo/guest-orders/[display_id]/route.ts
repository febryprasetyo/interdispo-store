import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { GuestOrderError, getGuestOrderPayload } from "../../../../../lib/payments"
import { queryString } from "../../../../cms-http"
import { safeError } from "../../../../../lib/safe-error"

function extractAuth(req: MedusaRequest): { token?: string; customerId?: string } {
  const queryToken = queryString(req.query?.token)
  const headerToken = queryString(req.headers["x-guest-token"])
  const authContext = (req as unknown as { auth_context?: { actor_id?: string; actor_type?: string } }).auth_context
  const customerId = authContext?.actor_type === "customer" ? authContext.actor_id : undefined
  return { token: queryToken ?? headerToken, customerId }
}

function handleGuestOrderError(res: MedusaResponse, error: unknown): void {
  if (error instanceof GuestOrderError) {
    res.status(error.status).json({ type: "invalid_data", code: error.code, message: error.message })
    return
  }
  console.error("[guest-orders] error:", safeError(error))
  res.status(500).json({ type: "unknown_error", code: "GUEST_ORDER_ERROR", message: "Gagal memproses pesanan." })
}

/** GET /store/interdispo/guest-orders/:display_id — returns live order state, channels & attempt. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const displayId = (req.params?.display_id ?? "").trim()
  if (!displayId) {
    res.status(400).json({ type: "invalid_data", code: "MISSING_DISPLAY_ID", message: "Display ID wajib diisi." })
    return
  }
  try {
    res.setHeader("Cache-Control", "no-store")
    const { token, customerId } = extractAuth(req)
    const payload = await getGuestOrderPayload(displayId, token, customerId)
    res.status(200).json(payload)
  } catch (error) {
    handleGuestOrderError(res, error)
  }
}

import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import { GuestOrderError, cancelGuestOrder } from "../../../../../../lib/payments"
import { queryString } from "../../../../../cms-http"
import { safeError } from "../../../../../../lib/safe-error"

const cancelSchema = z.object({ token: z.string().trim().optional() }).optional()

/**
 * POST /store/interdispo/guest-orders/:display_id/cancel — "Batalkan & Kembalikan ke Keranjang":
 * cancels the active Midtrans transaction, releases reserved stock, and cancels the order.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const displayId = (req.params?.display_id ?? "").trim()
  const parsed = cancelSchema.safeParse(req.body ?? undefined)
  if (!displayId || !parsed.success) {
    res.status(400).json({ type: "invalid_data", code: "INVALID_CANCEL_INPUT", message: "Permintaan pembatalan tidak valid." })
    return
  }

  const queryToken = queryString(req.query?.token)
  const headerToken = queryString(req.headers["x-guest-token"])
  const authContext = (req as unknown as { auth_context?: { actor_id?: string; actor_type?: string } }).auth_context
  const customerId = authContext?.actor_type === "customer" ? authContext.actor_id : undefined

  try {
    const result = await cancelGuestOrder({
      displayId,
      token: parsed.data?.token ?? queryToken ?? headerToken,
      customerId,
    })
    res.status(200).json(result)
  } catch (error) {
    if (error instanceof GuestOrderError) {
      res.status(error.status).json({ type: "invalid_data", code: error.code, message: error.message })
      return
    }
    console.error("[guest-orders] cancel error:", safeError(error))
    res.status(500).json({ type: "unknown_error", code: "CANCEL_FAILED", message: "Gagal membatalkan pesanan." })
  }
}

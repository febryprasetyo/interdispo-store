import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import { GuestOrderError, simulateGuestOrderPayment } from "../../../../../../lib/payments"
import { getPaymentMode } from "../../../../../../lib/providers/midtrans"
import { getAppEnvironment } from "../../../../../../lib/environment"
import { queryString } from "../../../../../cms-http"
import { safeError } from "../../../../../../lib/safe-error"

const simSchema = z.object({
  action: z.enum(["settlement", "expire", "cancel"]),
  token: z.string().trim().optional(),
})

/** POST /store/interdispo/guest-orders/:display_id/simulate-payment — mock-only simulator (403 in live). */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  // Simulator hanya untuk lingkungan sandbox, tidak pernah di production (walau Midtrans masih mock).
  if (getPaymentMode() === "live" || getAppEnvironment() === "production") {
    res.status(403).json({
      type: "not_allowed",
      code: "SIMULATOR_DISABLED_IN_LIVE",
      message: "Simulasi pembayaran dinonaktifkan pada mode live.",
    })
    return
  }

  const displayId = (req.params?.display_id ?? "").trim()
  const parsed = simSchema.safeParse(req.body)
  if (!displayId || !parsed.success) {
    res.status(400).json({
      type: "invalid_data",
      code: "INVALID_SIMULATION_INPUT",
      message: "Parameter simulasi tidak valid.",
    })
    return
  }

  const queryToken = queryString(req.query?.token)
  const headerToken = queryString(req.headers["x-guest-token"])
  const authContext = (req as unknown as { auth_context?: { actor_id?: string; actor_type?: string } }).auth_context
  const customerId = authContext?.actor_type === "customer" ? authContext.actor_id : undefined

  try {
    const result = await simulateGuestOrderPayment({
      displayId,
      action: parsed.data.action,
      token: parsed.data.token ?? queryToken ?? headerToken,
      customerId,
    })
    res.status(200).json(result)
  } catch (error) {
    if (error instanceof GuestOrderError) {
      res.status(error.status).json({ type: "invalid_data", code: error.code, message: error.message })
      return
    }
    console.error("[guest-orders] simulate-payment error:", safeError(error))
    res.status(500).json({ type: "unknown_error", code: "SIMULATION_FAILED", message: "Gagal menjalankan simulasi." })
  }
}

import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  CheckoutError,
  completeServerAuthoritativeCheckout,
  validateCheckoutInput,
} from "../../../../../lib/checkout"

/** POST /store/interdispo/checkout/complete — server-authoritative checkout & stock reservation. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = validateCheckoutInput(req.body)
  if (!parsed.success) {
    res.status(400).json({
      type: "invalid_data",
      code: "INVALID_CHECKOUT_INPUT",
      message: parsed.message,
      error: parsed.message,
    })
    return
  }

  try {
    const authCtx = (req as { auth_context?: { actor_id?: string; actor_type?: string } }).auth_context
    const customerId = authCtx?.actor_type === "customer" ? authCtx.actor_id ?? null : null
    const result = await completeServerAuthoritativeCheckout({
      ...parsed.data,
      customerId,
    })
    res.status(result.idempotent ? 200 : 201).json(result)
  } catch (err) {
    if (err instanceof CheckoutError) {
      res.status(err.status).json({
        type: err.status === 409 ? "conflict" : "invalid_data",
        code: err.code,
        message: err.message,
        error: err.message,
        ...(err.details ?? {}),
      })
      return
    }
    console.error("[store/interdispo/checkout/complete] error:", err)
    res.status(500).json({
      type: "server_error",
      code: "CHECKOUT_COMPLETE_ERROR",
      message: "Terjadi kesalahan saat memproses pesanan.",
      error: "Terjadi kesalahan saat memproses pesanan.",
    })
  }
}

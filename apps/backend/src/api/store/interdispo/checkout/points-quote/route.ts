import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveAuthenticatedCustomerId } from "../../../../../lib/account"
import { CheckoutError, quoteCheckoutPoints, validatePointsQuoteInput } from "../../../../../lib/checkout"
import { safeError } from "../../../../../lib/safe-error"

/** POST /store/interdispo/checkout/points-quote — Poin Dispo usable on the current cart. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = validatePointsQuoteInput(req.body)
  if (!parsed.success) {
    res.status(400).json({ type: "invalid_data", code: "INVALID_POINTS_QUOTE_INPUT", message: parsed.message })
    return
  }
  try {
    const quote = await quoteCheckoutPoints(parsed.data, resolveAuthenticatedCustomerId(req))
    res.status(200).json({ quote })
  } catch (err) {
    if (err instanceof CheckoutError) {
      res.status(err.status).json({ type: "invalid_data", code: err.code, message: err.message })
      return
    }
    console.error("[store/interdispo/checkout/points-quote] error:", safeError(err))
    res.status(500).json({ type: "server_error", code: "POINTS_QUOTE_ERROR", message: "Gagal menghitung poin." })
  }
}

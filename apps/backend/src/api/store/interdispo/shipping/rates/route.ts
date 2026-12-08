import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { validateRatesInput } from "../../../../../lib/checkout"
import { getShippingMode, getShippingProvider } from "../../../../../lib/providers/biteship"
import { safeError } from "../../../../../lib/safe-error"

/** POST /store/interdispo/shipping/rates — computes active courier rates & DB shipping rules. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = validateRatesInput(req.body)
  if (!parsed.success) {
    res.status(400).json({
      type: "invalid_data",
      code: "INVALID_RATES_INPUT",
      message: parsed.message,
      error: parsed.message,
    })
    return
  }

  try {
    const provider = getShippingProvider()
    const result = await provider.getRates(parsed.data)
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json({
      rates: result.rates,
      freeShippingThreshold: result.freeShippingThreshold,
      shippingInsuranceFee: result.shippingInsuranceFee,
      shippingMode: getShippingMode(),
    })
  } catch (err) {
    console.error("[store/interdispo/shipping/rates] error:", safeError(err))
    res.status(500).json({
      type: "server_error",
      code: "SHIPPING_RATES_ERROR",
      message: "Gagal menghitung tarif pengiriman.",
    })
  }
}

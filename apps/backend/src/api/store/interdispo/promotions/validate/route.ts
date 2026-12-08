import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import { validatePromotionCode } from "../../../../../lib/promotions"
import { safeError } from "../../../../../lib/safe-error"

const validateBodySchema = z.object({
  code: z.string().trim().min(1, "Kode promo wajib diisi."),
  subtotal: z.coerce.number().finite().min(0, "Subtotal tidak valid."),
  shippingFee: z.coerce.number().finite().min(0).optional().default(0),
})

/** POST /store/interdispo/promotions/validate — validates promo code against live Medusa DB. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = validateBodySchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      type: "invalid_data",
      code: "PROMOTION_VALIDATION_INPUT_ERROR",
      message: parsed.error.issues.map((i) => i.message).join("; "),
      is_valid: false,
      discount_amount: 0,
    })
    return
  }

  try {
    const result = await validatePromotionCode(parsed.data)
    if (!result.is_valid) {
      res.status(400).json({
        type: "invalid_data",
        code: "PROMOTION_INVALID",
        message: result.message ?? "Kode promo tidak valid.",
        is_valid: false,
        discount_amount: 0,
      })
      return
    }
    res.status(200).json(result)
  } catch (error) {
    console.error("[promotions] validate failed:", safeError(error))
    res.status(500).json({
      type: "unknown_error",
      code: "PROMOTION_VALIDATE_FAILED",
      message: "Gagal memvalidasi kode promo.",
    })
  }
}

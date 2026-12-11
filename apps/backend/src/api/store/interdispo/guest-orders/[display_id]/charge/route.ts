import type { PaymentChannel } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import { GuestOrderError, chargeGuestOrder } from "../../../../../../lib/payments"
import { MidtransChargeError } from "../../../../../../lib/providers/midtrans"
import { queryString } from "../../../../../cms-http"
import { safeError } from "../../../../../../lib/safe-error"

const chargeSchema = z.object({
  channel: z.enum([
    "qris",
    "va_bca",
    "va_mandiri",
    "va_bni",
    "va_bri",
    "va_permata",
    "va_cimb",
    "va_bsi",
    "va_danamon",
    "va_seabank",
    "va_saqu",
    "va_other",
    "gopay",
    "shopeepay",
    "cc",
  ]),
  card_token_id: z.string().trim().optional(),
  token: z.string().trim().optional(),
})

/** POST /store/interdispo/guest-orders/:display_id/charge — creates Midtrans charge & attempt. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const displayId = (req.params?.display_id ?? "").trim()
  const parsed = chargeSchema.safeParse(req.body)
  if (!displayId || !parsed.success) {
    res.status(400).json({
      type: "invalid_data",
      code: "INVALID_CHARGE_INPUT",
      message: parsed.success ? "Display ID wajib diisi." : parsed.error.issues.map((i) => i.message).join("; "),
    })
    return
  }

  const queryToken = queryString(req.query?.token)
  const headerToken = queryString(req.headers["x-guest-token"])
  const authContext = (req as unknown as { auth_context?: { actor_id?: string; actor_type?: string } }).auth_context
  const customerId = authContext?.actor_type === "customer" ? authContext.actor_id : undefined

  try {
    const result = await chargeGuestOrder({
      displayId,
      channel: parsed.data.channel as PaymentChannel,
      cardTokenId: parsed.data.card_token_id,
      token: parsed.data.token ?? queryToken ?? headerToken,
      customerId,
    })
    res.status(200).json(result)
  } catch (error) {
    if (error instanceof GuestOrderError) {
      res.status(error.status).json({ type: "invalid_data", code: error.code, message: error.message })
      return
    }
    if (error instanceof MidtransChargeError) {
      console.warn(
        `[guest-orders] Midtrans menolak charge (${error.providerStatus}): ${error.providerMessage}`
      )
      res.status(502).json({ type: "payment_error", code: error.code, message: error.message })
      return
    }
    console.error("[guest-orders] charge error:", safeError(error))
    res.status(500).json({ type: "unknown_error", code: "CHARGE_FAILED", message: "Gagal membuat tagihan pembayaran." })
  }
}

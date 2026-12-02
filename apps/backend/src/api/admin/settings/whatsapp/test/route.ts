import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import { PhoneNormalizationError, WhatsAppSendError } from "../../../../../lib/notifications/types"
import { sendWahaTestMessage } from "../../../../../lib/notifications/waha-admin-service"

const testSchema = z.object({
  phone: z.string().min(8, "Nomor WhatsApp wajib diisi."),
  message: z.string().max(1000).optional(),
})

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const parsed = testSchema.safeParse(req.body ?? {})
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || "Payload uji coba tidak valid.",
      })
      return
    }

    const result = await sendWahaTestMessage(parsed.data.phone, parsed.data.message)
    res.status(200).json(result)
  } catch (err) {
    if (err instanceof PhoneNormalizationError) {
      res.status(400).json({ error: err.message })
      return
    }
    if (err instanceof WhatsAppSendError) {
      res.status(502).json({ error: err.message, code: err.errorCode })
      return
    }
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal mengirim pesan uji coba WhatsApp.",
    })
  }
}

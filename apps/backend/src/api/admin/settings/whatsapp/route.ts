import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import {
  getWahaSessionStatus,
  performWahaSessionAction,
  type WahaSessionAction,
} from "../../../../lib/notifications/waha-admin-service"

const actionSchema = z.object({
  action: z.enum(["start", "restart", "stop", "logout"]),
})

export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  try {
    const snapshot = await getWahaSessionStatus()
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(snapshot)
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Gagal memeriksa status WAHA.",
    })
  }
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const parsed = actionSchema.safeParse(req.body ?? {})
    if (!parsed.success) {
      res.status(400).json({
        error: "Aksi tidak valid. Gunakan: start, restart, stop, atau logout.",
      })
      return
    }
    const snapshot = await performWahaSessionAction(parsed.data.action as WahaSessionAction)
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(snapshot)
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : "Gagal menjalankan aksi WAHA.",
    })
  }
}

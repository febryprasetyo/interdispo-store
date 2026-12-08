import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { confirmPasswordReset, sendAccountError } from "../../../../../lib/account"

/**
 * POST /store/interdispo/auth/reset-password
 * Validates a single-use reset token and sets the customer's new password.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>
    const token = typeof body.token === "string" ? body.token : ""
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : ""

    await confirmPasswordReset({ token, newPassword })

    res.status(200).json({
      ok: true,
      message: "Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.",
    })
  } catch (err) {
    sendAccountError(res, err, "auth:reset-password")
  }
}

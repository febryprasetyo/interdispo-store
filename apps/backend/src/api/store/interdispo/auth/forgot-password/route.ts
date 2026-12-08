import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requestPasswordReset, sendAccountError } from "../../../../../lib/account"

/**
 * POST /store/interdispo/auth/forgot-password
 * Requests a single-use password reset link email (anti-enumeration for valid email formats).
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>
    const email = typeof body.email === "string" ? body.email : ""

    await requestPasswordReset({
      email,
      requestedBy: "customer",
    })

    res.status(200).json({
      ok: true,
      message:
        "Jika alamat email terdaftar sebagai akun pelanggan, tautan reset kata sandi telah dikirim.",
    })
  } catch (err) {
    sendAccountError(res, err, "auth:forgot-password")
  }
}

import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  activateStaffAccount,
  inspectActivationToken,
} from "../../../lib/rbac-account/activation-service"
import { sendStaffActivatedConfirmationEmail } from "../../../lib/rbac-account/email"
import { getRequestIp, resolveAdminOrigin, sendAccountError } from "../../../lib/rbac-account/http"

/** GET /interdispo/admin-activation?token=... — validates a staff activation link (public). */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "no-store")
  try {
    const info = await inspectActivationToken(req.query.token)
    res.status(200).json(info)
  } catch (error) {
    sendAccountError(res, error, "Gagal memeriksa tautan aktivasi.")
  }
}

interface ActivationBody {
  token?: unknown
  new_password?: unknown
}

/** POST /interdispo/admin-activation — sets the new password and activates the staff account (public, rate limited). */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "no-store")
  const body = (req.body || {}) as ActivationBody
  try {
    const result = await activateStaffAccount({
      token: body.token,
      newPassword: body.new_password,
      ipAddress: getRequestIp(req),
    })
    res.status(200).json({ activated: true, email: result.email })
    // Confirmation email is best effort: activation already succeeded
    void sendStaffActivatedConfirmationEmail({
      email: result.email,
      firstName: result.firstName,
      purpose: result.purpose,
      loginUrl: `${resolveAdminOrigin(req)}/app/login`,
      activatedAt: new Date(),
    }).catch((err) =>
      console.warn("[admin-activation] Email konfirmasi gagal:", err instanceof Error ? err.message : err)
    )
  } catch (error) {
    sendAccountError(res, error, "Gagal mengaktifkan akun.")
  }
}

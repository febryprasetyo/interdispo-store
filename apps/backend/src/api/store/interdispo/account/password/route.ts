import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  changeCustomerPassword,
  requireActiveCustomerAuth,
  sendAccountError,
} from "../../../../../lib/account"

/**
 * POST /store/interdispo/account/password
 * Changes the authenticated active customer's password after verifying current password.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const body = (req.body ?? {}) as Record<string, unknown>
    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : ""
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : ""

    await changeCustomerPassword({
      customerId,
      currentPassword,
      newPassword,
    })

    res.status(200).json({
      ok: true,
      message: "Kata sandi Anda berhasil diperbarui.",
    })
  } catch (err) {
    sendAccountError(res, err, "password:post")
  }
}

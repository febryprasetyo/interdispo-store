import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requestPasswordReset, sendAccountError } from "../../../../../../lib/account"
import {
  AdminCustomerError,
  getAdminCustomerDetail,
  sendAdminCustomerError,
} from "../../../../../../lib/customers"

/**
 * POST /admin/interdispo/customers/:id/reset-password — triggers a 30-minute reset link email for a registered member.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customer = await getAdminCustomerDetail(req.params.id ?? "")
    if (!customer.has_account) {
      throw new AdminCustomerError(
        400,
        "GUEST_NO_ACCOUNT",
        "Pembeli guest belum memiliki akun login untuk reset kata sandi."
      )
    }
    if (!customer.email) {
      throw new AdminCustomerError(
        400,
        "CUSTOMER_NO_EMAIL",
        "Pelanggan tidak memiliki alamat email terdaftar."
      )
    }

    const storefrontOrigin =
      process.env.STOREFRONT_URL ||
      process.env.STOREFRONT_PUBLIC_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      undefined

    const result = await requestPasswordReset({
      email: customer.email,
      requestedBy: "admin",
      storefrontOrigin,
    })

    res.status(200).json({
      ok: true,
      email: result.email,
      message: `Tautan reset kata sandi telah dikirim ke ${result.email}.`,
    })
  } catch (err) {
    if (err instanceof AdminCustomerError) {
      sendAdminCustomerError(res, err, "reset-password")
      return
    }
    sendAccountError(res, err, "admin-reset-password")
  }
}

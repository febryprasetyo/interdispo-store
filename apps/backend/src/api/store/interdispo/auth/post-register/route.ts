import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  claimGuestOrdersForCustomer,
  getCustomerProfile,
  requireActiveCustomerAuth,
  sendAccountError,
  sendCustomerWelcomeNotifications,
} from "../../../../../lib/account"

/**
 * POST /store/interdispo/auth/post-register
 * Claims prior guest checkout orders matching the registered email and sends welcome notifications.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    const customerId = await requireActiveCustomerAuth(req)
    const profile = await getCustomerProfile(customerId)
    const { claimedOrdersCount } = await claimGuestOrdersForCustomer(customerId, profile.email)

    await sendCustomerWelcomeNotifications({
      customerId,
      email: profile.email,
      firstName: profile.first_name,
      lastName: profile.last_name,
      phone: profile.phone,
      claimedOrdersCount,
    })

    res.status(200).json({
      profile,
      claimedOrdersCount,
    })
  } catch (err) {
    sendAccountError(res, err, "auth:post-register")
  }
}

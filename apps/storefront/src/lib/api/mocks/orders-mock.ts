import ordersJson from "@/mocks/data/orders.json"
import type { TrackedOrderResponse, TrackOrderPayload } from "../types"

interface RawOrderRecord extends TrackedOrderResponse {
  customerPhone?: string
  customerEmail?: string
}

const DEMO_ORDERS = ordersJson as RawOrderRecord[]

export function mockTrackOrder(
  payload: TrackOrderPayload
): TrackedOrderResponse | null {
  const normalizedId = payload.displayId.trim().toUpperCase()
  if (!normalizedId) return null

  const found = DEMO_ORDERS.find(
    (order) => order.displayId.toUpperCase() === normalizedId
  )
  if (!found) return null

  const rawContact = payload.contact?.trim().toLowerCase() ?? ""
  if (rawContact) {
    const emailMatch = found.customerEmail
      ? found.customerEmail.toLowerCase().includes(rawContact)
      : false
    const cleanInputDigits = rawContact.replace(/\D/g, "")
    const phoneMatch =
      found.customerPhone && cleanInputDigits.length >= 4
        ? found.customerPhone.replace(/\D/g, "").includes(cleanInputDigits)
        : false

    if (!emailMatch && !phoneMatch) {
      return null
    }
  }

  const { customerPhone: _phone, customerEmail: _email, ...publicOrder } = found
  return publicOrder
}

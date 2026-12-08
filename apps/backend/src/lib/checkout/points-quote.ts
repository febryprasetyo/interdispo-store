import type { CheckoutPointsQuote } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { quoteRedeem } from "../loyalty"
import { validatePromotionCode } from "../promotions"
import { resolveCheckoutItems } from "./checkout-items"
import type { PointsQuoteInput } from "./validators"

/**
 * Points the customer can use on this cart. Prices and the order-level promo are resolved on the
 * server exactly like the checkout does, so the quote matches what checkout will accept.
 */
export async function quoteCheckoutPoints(
  input: PointsQuoteInput,
  customerId: string | null
): Promise<CheckoutPointsQuote> {
  const resolvedItems = await resolveCheckoutItems(input.items)
  const subtotal = resolvedItems.reduce((sum, { item, unitPrice }) => sum + unitPrice * item.quantity, 0)

  let orderDiscount = 0
  if (input.promoCode && input.promoCode.trim()) {
    const promo = await validatePromotionCode({ code: input.promoCode, subtotal, shippingFee: 0 })
    if (promo.is_valid) orderDiscount = Math.round(promo.order_discount_amount ?? 0)
  }
  return quoteRedeem(customerId, Math.max(0, subtotal - orderDiscount))
}

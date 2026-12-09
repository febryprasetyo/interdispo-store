import type { BiteshipRateOption } from "@/lib/api/types"

const TRUCKING_MIN_WEIGHT_GRAMS = 5000
const TRUCKING_RATE_PATTERN = /(jtr|truck|truk|cargo|kargo|gokil|big_?pack)/i

export function isTruckingShippingRate(rate: BiteshipRateOption): boolean {
  const haystack = [
    rate.courier_code,
    rate.courier_service_code,
    rate.courier_name,
    rate.service_name,
  ]
    .filter(Boolean)
    .join(" ")
  return TRUCKING_RATE_PATTERN.test(haystack)
}

/**
 * Filters out trucking/cargo options when total order weight is under 5 kg,
 * and sorts all remaining shipping rates from lowest price to highest.
 */
export function prepareCheckoutShippingRates(
  rates: BiteshipRateOption[],
  totalWeightGrams: number
): BiteshipRateOption[] {
  const filtered =
    totalWeightGrams < TRUCKING_MIN_WEIGHT_GRAMS
      ? rates.filter((rate) => !isTruckingShippingRate(rate))
      : rates

  // Safety fallback: never leave the user with zero couriers if all returned rates were cargo.
  const effective = filtered.length > 0 ? filtered : rates

  return [...effective].sort((a, b) => {
    if (a.price !== b.price) return a.price - b.price
    return `${a.courier_name} ${a.service_name}`.localeCompare(
      `${b.courier_name} ${b.service_name}`
    )
  })
}

import type { BiteshipRateOption } from "@/lib/api/types"

export const TRUCKING_MIN_WEIGHT_GRAMS = 5000
const TRUCKING_RATE_PATTERN = /(jtr|truck|truk|cargo|kargo|gokil|big_?pack|rex10)/i
const INSTANT_PATTERN = /(instant|gosend_?instant|grab_?instant|deliveree|lalamove|borzo|dash_?express)/i
const SAME_DAY_PATTERN = /(same_?day|sameday)/i
const NEXT_DAY_PATTERN = /(\byes\b|\bbest\b|\bons\b|next_?day|overnight|\bmdp\b|besok)/i
const ECONOMY_PATTERN = /(\boke\b|\bhalu\b|\beco\b|ekonom|jagopack|wahana)/i

export type ShippingCategoryId =
  | "ekonomi"
  | "reguler"
  | "next_day"
  | "same_day"
  | "instant"
  | "kargo"

export const SHIPPING_CATEGORY_LABELS: Record<ShippingCategoryId, string> = {
  ekonomi: "Ekonomi",
  reguler: "Reguler",
  next_day: "Next Day",
  same_day: "Same Day",
  instant: "Instant",
  kargo: "Kargo",
}

export interface ShippingCategoryGroup {
  id: ShippingCategoryId
  label: string
  rates: BiteshipRateOption[]
  minPrice: number
  maxPrice: number
  hasFreeOption: boolean
  durationSummary: string
}

function rateHaystack(rate: BiteshipRateOption): string {
  return [
    rate.courier_code,
    rate.courier_service_code,
    rate.courier_name,
    rate.service_name,
  ]
    .filter(Boolean)
    .join(" ")
}

export function isTruckingShippingRate(rate: BiteshipRateOption): boolean {
  return TRUCKING_RATE_PATTERN.test(rateHaystack(rate))
}

export function classifyShippingCategory(rate: BiteshipRateOption): ShippingCategoryId {
  if (isTruckingShippingRate(rate)) return "kargo"

  const serviceType = (rate.service_type ?? "").toLowerCase()
  const haystack = rateHaystack(rate)

  if (rate.is_instant || serviceType === "instant" || INSTANT_PATTERN.test(haystack)) {
    return "instant"
  }
  if (serviceType === "same_day" || SAME_DAY_PATTERN.test(haystack)) {
    return "same_day"
  }
  if (serviceType === "overnight" || NEXT_DAY_PATTERN.test(haystack)) {
    return "next_day"
  }
  if (ECONOMY_PATTERN.test(haystack)) {
    return "ekonomi"
  }
  return "reguler"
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

export function groupShippingRatesByCategory(
  rates: BiteshipRateOption[],
  isFreeShippingEligible: boolean
): ShippingCategoryGroup[] {
  const buckets = new Map<ShippingCategoryId, BiteshipRateOption[]>()

  for (const rate of rates) {
    const catId = classifyShippingCategory(rate)
    const list = buckets.get(catId) ?? []
    list.push(rate)
    buckets.set(catId, list)
  }

  const groups: ShippingCategoryGroup[] = []
  for (const [id, list] of buckets.entries()) {
    const sorted = [...list].sort((a, b) => a.price - b.price)
    const effectivePrices = sorted.map((r) =>
      isFreeShippingEligible && !r.is_instant ? 0 : r.price
    )
    const minPrice = Math.min(...effectivePrices)
    const maxPrice = Math.max(...effectivePrices)
    const hasFreeOption = sorted.some(
      (r) => isFreeShippingEligible && !r.is_instant && r.price > 0
    )

    groups.push({
      id,
      label: SHIPPING_CATEGORY_LABELS[id],
      rates: sorted,
      minPrice,
      maxPrice,
      hasFreeOption,
      durationSummary: sorted[0]?.duration_text || "1 - 3 hari",
    })
  }

  return groups.sort((a, b) => {
    if (a.minPrice !== b.minPrice) return a.minPrice - b.minPrice
    return a.label.localeCompare(b.label)
  })
}

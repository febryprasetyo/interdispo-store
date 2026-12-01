import type { BiteshipAreaOption, BiteshipRateOption } from "@/lib/api/types"
import { SHIPPING_INSURANCE_FEE } from "@/components/checkout/CheckoutShippingSelector"

export const DEFAULT_FALLBACK_AREA: BiteshipAreaOption = {
  id: "jaksel",
  label: "Jakarta Selatan — Kebayoran Baru",
  city: "Jakarta Selatan",
  district: "Kebayoran Baru",
  province: "DKI Jakarta",
  postalCode: "12160",
  zoneMultiplier: 1,
  instantAvailable: true,
}

export const DEFAULT_FALLBACK_RATES: BiteshipRateOption[] = [
  {
    courier_code: "jne",
    courier_service_code: "reg",
    courier_name: "JNE",
    service_name: "Reguler",
    price: 12000,
    insurance_fee: SHIPPING_INSURANCE_FEE,
    duration_text: "1 - 2 hari",
    is_instant: false,
  },
  {
    courier_code: "sicepat",
    courier_service_code: "best",
    courier_name: "SiCepat",
    service_name: "BEST",
    price: 18000,
    insurance_fee: SHIPPING_INSURANCE_FEE,
    duration_text: "1 hari (Besok Sampai)",
    is_instant: false,
  },
  {
    courier_code: "jnt",
    courier_service_code: "ez",
    courier_name: "J&T",
    service_name: "Express",
    price: 13000,
    insurance_fee: SHIPPING_INSURANCE_FEE,
    duration_text: "1 - 2 hari",
    is_instant: false,
  },
  {
    courier_code: "gojek",
    courier_service_code: "instant",
    courier_name: "Gojek",
    service_name: "Instant",
    price: 28000,
    insurance_fee: SHIPPING_INSURANCE_FEE,
    duration_text: "2 - 3 jam",
    is_instant: true,
  },
  {
    courier_code: "grab",
    courier_service_code: "instant",
    courier_name: "Grab",
    service_name: "Instant",
    price: 26500,
    insurance_fee: SHIPPING_INSURANCE_FEE,
    duration_text: "2 - 3 jam",
    is_instant: true,
  },
]

export interface CheckoutFormErrors {
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  area?: string
  streetAddress?: string
  postalCode?: string
  rate?: string
  acceptedTerms?: string
}

export interface AvailablePromoOption {
  code: string
  title: string
  discountLabel: string
}

export interface AppliedPromo {
  code: string
  title: string
  discountAmount: number
}

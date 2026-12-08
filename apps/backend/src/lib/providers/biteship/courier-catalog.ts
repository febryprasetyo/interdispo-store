import type { BiteshipRateOption } from "@interdispo/shared-types" with { "resolution-mode": "import" }

export interface CourierServiceTemplate {
  courier_code: string
  courier_service_code: string
  courier_name: string
  service_name: string
  base_price_per_kg: number
  duration_text: string
  is_instant: boolean
  description: string
  waybill_prefix: string
}

export const COURIER_TEMPLATES: CourierServiceTemplate[] = [
  {
    courier_code: "gojek",
    courier_service_code: "instant",
    courier_name: "Gojek",
    service_name: "GoSend Instant",
    base_price_per_kg: 22000,
    duration_text: "1 - 3 jam",
    is_instant: true,
    description: "Pengiriman instan kurir motor khusus area Jabodetabek.",
    waybill_prefix: "GJK-IDP",
  },
  {
    courier_code: "grab",
    courier_service_code: "instant",
    courier_name: "Grab",
    service_name: "GrabExpress Instant",
    base_price_per_kg: 23000,
    duration_text: "1 - 3 jam",
    is_instant: true,
    description: "Pengiriman cepat point-to-point area Jabodetabek.",
    waybill_prefix: "GRB-IDP",
  },
  {
    courier_code: "jne",
    courier_service_code: "reg",
    courier_name: "JNE",
    service_name: "JNE Reguler",
    base_price_per_kg: 12000,
    duration_text: "2 - 3 hari",
    is_instant: false,
    description: "Layanan reguler nasional dengan pelacakan penuh.",
    waybill_prefix: "JNE-IDP",
  },
  {
    courier_code: "jne",
    courier_service_code: "yes",
    courier_name: "JNE",
    service_name: "JNE YES",
    base_price_per_kg: 24000,
    duration_text: "1 hari",
    is_instant: false,
    description: "Yakin Esok Sampai untuk kebutuhan klinis mendesak.",
    waybill_prefix: "JNE-IDP",
  },
  {
    courier_code: "sicepat",
    courier_service_code: "reg",
    courier_name: "SiCepat",
    service_name: "SiCepat Reguler",
    base_price_per_kg: 11500,
    duration_text: "2 - 3 hari",
    is_instant: false,
    description: "Pengiriman reguler ekonomis ke seluruh Indonesia.",
    waybill_prefix: "SCP-IDP",
  },
  {
    courier_code: "sicepat",
    courier_service_code: "best",
    courier_name: "SiCepat",
    service_name: "SiCepat BEST",
    base_price_per_kg: 21000,
    duration_text: "1 hari",
    is_instant: false,
    description: "Besok Sampai Tujuan dengan prioritas pickup.",
    waybill_prefix: "SCP-IDP",
  },
  {
    courier_code: "paxel",
    courier_service_code: "sameday",
    courier_name: "Paxel",
    service_name: "Paxel Sameday",
    base_price_per_kg: 18000,
    duration_text: "6 - 8 jam",
    is_instant: false,
    description: "Pengiriman sameday antarkota dengan penanganan rapi.",
    waybill_prefix: "PXL-IDP",
  },
  {
    courier_code: "jnt",
    courier_service_code: "ez",
    courier_name: "J&T",
    service_name: "J&T Express EZ",
    base_price_per_kg: 12500,
    duration_text: "2 - 3 hari",
    is_instant: false,
    description: "Pengiriman reguler dengan jangkauan luas.",
    waybill_prefix: "JNT-IDP",
  },
  {
    courier_code: "jnt_cargo",
    courier_service_code: "std",
    courier_name: "J&T Cargo",
    service_name: "J&T Cargo Standar",
    base_price_per_kg: 9000,
    duration_text: "3 - 5 hari",
    is_instant: false,
    description: "Pengiriman kargo hemat untuk paket besar dan pembelian grosir.",
    waybill_prefix: "JNC-IDP",
  },
  {
    courier_code: "anteraja",
    courier_service_code: "reg",
    courier_name: "AnterAja",
    service_name: "AnterAja Reguler",
    base_price_per_kg: 11500,
    duration_text: "2 - 3 hari",
    is_instant: false,
    description: "Pengiriman reguler cepat dengan penjemputan terjadwal.",
    waybill_prefix: "ANT-IDP",
  },
  {
    courier_code: "idexpress",
    courier_service_code: "std",
    courier_name: "ID Express",
    service_name: "ID Express Standar",
    base_price_per_kg: 11000,
    duration_text: "2 - 4 hari",
    is_instant: false,
    description: "Pengiriman ekonomis antarkota seluruh Indonesia.",
    waybill_prefix: "IDX-IDP",
  },
  {
    courier_code: "tiki",
    courier_service_code: "reg",
    courier_name: "TIKI",
    service_name: "TIKI Reguler",
    base_price_per_kg: 12000,
    duration_text: "2 - 3 hari",
    is_instant: false,
    description: "Pengiriman reguler nasional TIKI.",
    waybill_prefix: "TKI-IDP",
  },
  {
    courier_code: "pos",
    courier_service_code: "reg",
    courier_name: "Pos Indonesia",
    service_name: "Pos Reguler",
    base_price_per_kg: 11000,
    duration_text: "3 - 5 hari",
    is_instant: false,
    description: "Layanan nasional hingga kecamatan terluar.",
    waybill_prefix: "POS-IDP",
  },
  {
    courier_code: "borzo",
    courier_service_code: "instant",
    courier_name: "Borzo",
    service_name: "Borzo Instant",
    base_price_per_kg: 21000,
    duration_text: "1 - 3 jam",
    is_instant: true,
    description: "Pengiriman instan kurir lokal untuk area perkotaan.",
    waybill_prefix: "BRZ-IDP",
  },
  {
    courier_code: "dash_express",
    courier_service_code: "instant",
    courier_name: "Dash Express",
    service_name: "Dash Express Instant",
    base_price_per_kg: 22000,
    duration_text: "1 - 3 jam",
    is_instant: true,
    description: "Pengiriman cepat point-to-point instan.",
    waybill_prefix: "DSH-IDP",
  },
  {
    courier_code: "deliveree",
    courier_service_code: "instant",
    courier_name: "Deliveree",
    service_name: "Deliveree Instant",
    base_price_per_kg: 35000,
    duration_text: "2 - 4 jam",
    is_instant: true,
    description: "Armada kendaraan khusus untuk paket besar atau grosir.",
    waybill_prefix: "DLV-IDP",
  },
  {
    courier_code: "lalamove",
    courier_service_code: "instant",
    courier_name: "Lalamove",
    service_name: "Lalamove Instant",
    base_price_per_kg: 24000,
    duration_text: "1 - 3 jam",
    is_instant: true,
    description: "Pengiriman instan on-demand motor & mobil.",
    waybill_prefix: "LLM-IDP",
  },
  {
    courier_code: "lion",
    courier_service_code: "regpack",
    courier_name: "Lion Parcel",
    service_name: "Lion Parcel Regpack",
    base_price_per_kg: 11500,
    duration_text: "2 - 4 hari",
    is_instant: false,
    description: "Pengiriman reguler udara & darat seluruh Indonesia.",
    waybill_prefix: "LNP-IDP",
  },
  {
    courier_code: "ninja",
    courier_service_code: "standard",
    courier_name: "Ninja Xpress",
    service_name: "Ninja Standard",
    base_price_per_kg: 12000,
    duration_text: "2 - 3 hari",
    is_instant: false,
    description: "Pengiriman reguler dengan pelacakan real-time.",
    waybill_prefix: "NJX-IDP",
  },
  {
    courier_code: "rara",
    courier_service_code: "reg",
    courier_name: "Rara Delivery",
    service_name: "Rara Reguler",
    base_price_per_kg: 13000,
    duration_text: "1 - 2 hari",
    is_instant: false,
    description: "Pengiriman terjadwal area perkotaan.",
    waybill_prefix: "RRA-IDP",
  },
  {
    courier_code: "rex",
    courier_service_code: "rex10",
    courier_name: "REX",
    service_name: "REX-10 Kargo",
    base_price_per_kg: 8500,
    duration_text: "3 - 6 hari",
    is_instant: false,
    description: "Pengiriman kargo hemat untuk muatan besar.",
    waybill_prefix: "REX-IDP",
  },
  {
    courier_code: "rpx",
    courier_service_code: "mdp",
    courier_name: "RPX",
    service_name: "RPX Midday",
    base_price_per_kg: 15000,
    duration_text: "1 - 3 hari",
    is_instant: false,
    description: "Pengiriman ekspres terintegrasi RPX.",
    waybill_prefix: "RPX-IDP",
  },
  {
    courier_code: "sap",
    courier_service_code: "reg",
    courier_name: "SAP Express",
    service_name: "SAP Reguler",
    base_price_per_kg: 11500,
    duration_text: "2 - 4 hari",
    is_instant: false,
    description: "Pengiriman reguler SAP Express nasional.",
    waybill_prefix: "SAP-IDP",
  },
  {
    courier_code: "sentralcargo",
    courier_service_code: "std",
    courier_name: "Sentral Cargo",
    service_name: "Sentral Cargo Standar",
    base_price_per_kg: 8500,
    duration_text: "3 - 6 hari",
    is_instant: false,
    description: "Pengiriman kargo darat & udara untuk paket besar.",
    waybill_prefix: "STC-IDP",
  },
  {
    courier_code: "tlx",
    courier_service_code: "reg",
    courier_name: "TLX",
    service_name: "TLX Reguler",
    base_price_per_kg: 11500,
    duration_text: "2 - 4 hari",
    is_instant: false,
    description: "Pengiriman reguler nasional TLX.",
    waybill_prefix: "TLX-IDP",
  },
  {
    courier_code: "wahana",
    courier_service_code: "normal",
    courier_name: "Wahana",
    service_name: "Wahana Ekonomis",
    base_price_per_kg: 9000,
    duration_text: "3 - 5 hari",
    is_instant: false,
    description: "Pengiriman reguler ekonomis Wahana.",
    waybill_prefix: "WHN-IDP",
  },
]

export function getWaybillPrefix(courierCode: string): string {
  const normalized = courierCode.trim().toLowerCase()
  const match = COURIER_TEMPLATES.find((c) => c.courier_code === normalized)
  if (match) return match.waybill_prefix
  return `${normalized.slice(0, 3).toUpperCase() || "IDP"}-IDP`
}

export function buildCourierRates(params: {
  activeCourierCodes: string[]
  weightGrams: number
  zoneMultiplier: number
  instantAvailable: boolean
  subtotal: number
  freeShippingThreshold: number
  shippingInsuranceFee: number
}): BiteshipRateOption[] {
  const activeSet = new Set(params.activeCourierCodes.map((c) => c.trim().toLowerCase()))
  const weightKg = Math.max(1, Math.ceil(Math.max(100, params.weightGrams) / 1000))
  const multiplier = Math.max(1, params.zoneMultiplier || 1)
  const qualifiesFreeShipping =
    params.freeShippingThreshold > 0 && params.subtotal >= params.freeShippingThreshold

  return COURIER_TEMPLATES.filter((tpl) => {
    if (activeSet.size > 0 && !activeSet.has(tpl.courier_code)) return false
    if (tpl.is_instant && !params.instantAvailable) return false
    return true
  }).map((tpl) => {
    const rawPrice = tpl.base_price_per_kg * weightKg * multiplier
    const roundedPrice = Math.round(rawPrice / 500) * 500
    const freeEligible = qualifiesFreeShipping && !tpl.is_instant
    return {
      courier_code: tpl.courier_code,
      courier_service_code: tpl.courier_service_code,
      courier_name: tpl.courier_name,
      service_name: tpl.service_name,
      price: freeEligible ? 0 : roundedPrice,
      insurance_fee: params.shippingInsuranceFee,
      duration_text: tpl.duration_text,
      is_instant: tpl.is_instant,
      description: tpl.description,
      free_shipping_eligible: freeEligible,
    }
  })
}

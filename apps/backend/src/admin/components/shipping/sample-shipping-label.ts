import { resolveAdminCourierIconUrl } from "../../lib/courier-icons"
import type { ShippingLabelData } from "./shipping-label-modal"

export type SampleCourierCode = "jne" | "jnt" | "sicepat" | "gojek" | "anteraja"

export interface SamplePreviewLogos {
  brandLogoUrl?: string | null
  courierLogos?: Partial<Record<SampleCourierCode, string | null>>
}

export interface SampleCourierOption {
  code: SampleCourierCode
  label: string
  courierName: string
  serviceName: string
  waybillId: string
  routingCode: string | null
  shippingFee: number
  insuranceFee: number
}

export const SAMPLE_COURIER_OPTIONS: SampleCourierOption[] = [
  {
    code: "jne",
    label: "JNE",
    courierName: "JNE Express",
    serviceName: "REG",
    waybillId: "JNE008492014829",
    routingCode: "CGK-BDG-01",
    shippingFee: 38000,
    insuranceFee: 2000,
  },
  {
    code: "jnt",
    label: "J&T",
    courierName: "J&T Express",
    serviceName: "EZ",
    waybillId: "JP8291047261",
    routingCode: "BDG-102",
    shippingFee: 34000,
    insuranceFee: 2000,
  },
  {
    code: "sicepat",
    label: "SiCepat",
    courierName: "SiCepat Ekspres",
    serviceName: "BEST",
    waybillId: "004192837465",
    routingCode: "CGK-JKT-04",
    shippingFee: 36000,
    insuranceFee: 2000,
  },
  {
    code: "gojek",
    label: "Gojek",
    courierName: "GoSend Instant",
    serviceName: "Instant",
    waybillId: "GK-INST-902841",
    routingCode: "JKT-SEL",
    shippingFee: 45000,
    insuranceFee: 2500,
  },
  {
    code: "anteraja",
    label: "Anteraja",
    courierName: "Anteraja",
    serviceName: "Regular",
    waybillId: "10008472910345",
    routingCode: "CGK-SBY-02",
    shippingFee: 32000,
    insuranceFee: 2000,
  },
]

const SAMPLE_ITEMS = [
  {
    title: "Sarung Tangan Nitril Bebas Bedak (Box 100)",
    sku: "ID-SRG-M100",
    quantity: 2,
    weightGrams: 1100,
  },
  {
    title: "Kasa Steril Medis 16x16 cm (Pack 10)",
    sku: "ID-KSA-1616",
    quantity: 1,
    weightGrams: 400,
  },
]

/**
 * Builds a realistic Interdispo sample shipping label for live settings preview
 * and sample PDF printing.
 */
export function buildSampleShippingLabel(
  courierCode: SampleCourierCode = "jne",
  previewLogos?: SamplePreviewLogos
): ShippingLabelData {
  const preset =
    SAMPLE_COURIER_OPTIONS.find((opt) => opt.code === courierCode) ??
    SAMPLE_COURIER_OPTIONS[0]

  const totalQuantity = SAMPLE_ITEMS.reduce((sum, item) => sum + item.quantity, 0)
  const totalWeightGrams = SAMPLE_ITEMS.reduce(
    (sum, item) => sum + item.weightGrams * item.quantity,
    0
  )

  return {
    orderId: "sample-order-interdispo",
    displayId: "ID-2026-00418",
    waybillId: preset.waybillId,
    referenceId: "INV-IDP-20261209-0418",
    routingCode: preset.routingCode,
    trackingId: preset.waybillId,
    courierCode: preset.code,
    courierName: preset.courierName,
    courierLogoUrl:
      previewLogos?.courierLogos?.[preset.code] ?? resolveAdminCourierIconUrl(preset.code, null),
    brandLogoUrl: previewLogos?.brandLogoUrl ?? null,
    serviceName: preset.serviceName,
    shippingFee: preset.shippingFee,
    insuranceFee: preset.insuranceFee,
    totalQuantity,
    totalWeightGrams,
    origin: {
      contactName: "Gudang Interdispo Jakarta",
      contactPhone: "02180624510",
      address: "Jl. Kesehatan Raya No. 48, Kebayoran Baru, Jakarta Selatan",
      postalCode: "12160",
    },
    destination: {
      recipientName: "Dr. Hendra Wijaya",
      recipientPhone: "081234567890",
      streetAddress: "Klinik Pratama Medika, Jl. Diponegoro No. 22",
      district: "Citarum",
      city: "Bandung",
      province: "Jawa Barat",
      postalCode: "40115",
    },
    items: SAMPLE_ITEMS.map((item) => ({ ...item })),
    note: "Kirim pada jam operasional klinik (08.00 - 17.00). Wajib rekam Video Unboxing Paket.",
  }
}

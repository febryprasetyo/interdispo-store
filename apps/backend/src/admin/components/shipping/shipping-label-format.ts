import { formatRupiah } from "../../lib/format"

export type ShippingLabelPaperSize = "thermal" | "a4"

export interface ShippingLabelSettings {
  showInsurance: boolean
  showInsuranceNominal: boolean
  showShippingFee: boolean
  showItemList: boolean
  showItemDescription: boolean
  showItemSku: boolean
  showSenderPhone: boolean
  showSenderAddress: boolean
  maskRecipientPhone: boolean
  maskRecipientName: boolean
  defaultPaperSize: ShippingLabelPaperSize
}

export const DEFAULT_SHIPPING_LABEL_SETTINGS: ShippingLabelSettings = {
  showInsurance: true,
  showInsuranceNominal: true,
  showShippingFee: true,
  showItemList: true,
  showItemDescription: true,
  showItemSku: true,
  showSenderPhone: true,
  showSenderAddress: true,
  maskRecipientPhone: false,
  maskRecipientName: false,
  defaultPaperSize: "thermal",
}

/**
 * Masks a recipient phone number for privacy on printed shipping labels:
 * - length > 6: first 4 chars + "******" + last 2 chars (e.g. "0812******90")
 * - length 3..6: first 2 chars + "****"
 * - length <= 2: "****"
 * - empty: "-"
 */
export function maskRecipientPhoneValue(phone: string): string {
  const cleaned = phone.trim()
  if (!cleaned) return "-"
  if (cleaned.length <= 2) return "****"
  if (cleaned.length <= 6) return `${cleaned.slice(0, 2)}****`
  return `${cleaned.slice(0, 4)}******${cleaned.slice(-2)}`
}

/**
 * Masks a recipient name word-by-word keeping each word's initial letter (e.g. "John Doe" -> "J****** D******").
 */
export function maskRecipientNameValue(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "-"
  return parts.map((word) => `${word.charAt(0)}******`).join(" ")
}

/**
 * Formats insurance fee as Rupiah nominal when `showNominal` is true, or "Ya" / "Tidak" otherwise.
 */
export function formatLabelInsuranceValue(
  insuranceFee: number,
  showNominal: boolean
): string {
  if (showNominal) {
    return formatRupiah(insuranceFee)
  }
  return insuranceFee > 0 ? "Ya" : "Tidak"
}

/**
 * Formats a single line item according to item description and SKU visibility toggles.
 */
export function formatLabelItemLine(
  item: { title: string; sku: string | null; quantity: number },
  settings: Pick<ShippingLabelSettings, "showItemDescription" | "showItemSku">
): string {
  const skuPart = settings.showItemSku && item.sku ? `[${item.sku}] ` : ""
  if (settings.showItemDescription) {
    return `${skuPart}${item.quantity}x ${item.title}`
  }
  if (skuPart) {
    return `${skuPart}${item.quantity}x`
  }
  return `${item.quantity}x Item`
}

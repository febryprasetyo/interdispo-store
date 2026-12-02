import type {
  ComposedWhatsAppMessage,
  OrderConfirmationContext,
  OrderConfirmationItem,
  WhatsAppTemplateParams,
} from "./types"

const DEFAULT_PAYMENT_STATUS_LABEL = "LUNAS (Pembayaran Diterima)"
const DEFAULT_STOREFRONT_URL = "https://interdispo.id"
const MAX_VISIBLE_ITEMS = 3

/** Memformat angka menjadi string Rupiah Indonesia tanpa spasi tak konsisten antar runtime. */
export function formatRupiahId(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0
  const grouped = safeAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  return `Rp ${grouped}`
}

/** Menyusun ringkasan item pesanan (maksimal 3 item eksplisit + sisa item produk medis). */
export function formatOrderItemSummary(
  items: OrderConfirmationItem[],
  maxVisible = MAX_VISIBLE_ITEMS
): { bulletLines: string[]; inlineSummary: string } {
  const validItems = items.filter((item) => item && item.title.trim().length > 0)
  if (validItems.length === 0) {
    return {
      bulletLines: ["- Perlengkapan Medis Interdispo"],
      inlineSummary: "Perlengkapan Medis Interdispo",
    }
  }

  const visible = validItems.slice(0, maxVisible).map((item) => {
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? Math.round(item.quantity) : 1
    return `${item.title.trim()} x${qty}`
  })

  const remainingCount = validItems.length - visible.length
  const bulletLines = visible.map((entry) => `- ${entry}`)
  const inlineParts = [...visible]

  if (remainingCount > 0) {
    const remainderText = `+ ${remainingCount} produk medis lainnya`
    bulletLines.push(`- ${remainderText}`)
    inlineParts.push(remainderText)
  }

  return {
    bulletLines,
    inlineSummary: inlineParts.join(", "),
  }
}

/**
 * Membentuk teks pesan WhatsApp (untuk mock & WAHA) serta parameter terstruktur
 * (untuk Meta Graph API Utility template) dari satu konteks pesanan guest.
 */
export function buildGuestPaymentConfirmationMessage(
  ctx: OrderConfirmationContext
): ComposedWhatsAppMessage {
  const buyerName = ctx.buyerName?.trim() || "Pelanggan"
  const displayId = ctx.displayId.trim()
  const paymentStatusLabel = ctx.paymentStatusLabel?.trim() || DEFAULT_PAYMENT_STATUS_LABEL
  const grossAmountFormatted = formatRupiahId(ctx.grossAmount)
  const baseUrl = (
    ctx.storefrontPublicUrl ||
    process.env.STOREFRONT_PUBLIC_URL ||
    DEFAULT_STOREFRONT_URL
  ).replace(/\/+$/, "")

  const manualTrackingUrl = `${baseUrl}/lacak-pesanan`
  const magicLinkUrl = `${manualTrackingUrl}?order=${encodeURIComponent(displayId)}&token=${encodeURIComponent(ctx.trackingToken)}`
  const { bulletLines, inlineSummary } = formatOrderItemSummary(ctx.items)

  const templateParams: WhatsAppTemplateParams = {
    buyerName,
    displayId,
    itemSummary: inlineSummary,
    grossAmountFormatted,
    paymentStatusLabel,
    magicLinkUrl,
    manualTrackingUrl,
  }

  const textBody = [
    `Halo ${buyerName},`,
    "",
    "Terima kasih telah berbelanja perlengkapan medis di Interdispo.",
    "Pembayaran Anda telah kami terima dengan rincian berikut:",
    "",
    `No. Pesanan: ${displayId}`,
    `Status Pembayaran: ${paymentStatusLabel}`,
    "Ringkasan Produk:",
    ...bulletLines,
    `Total Pembayaran: ${grossAmountFormatted}`,
    "",
    "Lacak pesanan Anda dalam 1 klik melalui tautan berikut:",
    magicLinkUrl,
    "",
    "Jika tautan di atas tidak dapat dibuka, Anda dapat melacak secara manual di:",
    manualTrackingUrl,
    `lalu masukkan No. Pesanan (${displayId}) dan No. WhatsApp atau Email yang digunakan saat checkout.`,
    "",
    "Salam sehat,",
    "Tim Interdispo",
  ].join("\n")

  return { textBody, templateParams }
}

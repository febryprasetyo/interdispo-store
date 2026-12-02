/** Builds a consistent wa.me link from a 62-prefixed number and optional prefilled message. */
export function buildWhatsAppHref(number: string, message?: string): string {
  const digits = String(number ?? "").replace(/\D/g, "")
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits
  const text = message?.trim()
  return text ? `https://wa.me/${normalized}?text=${encodeURIComponent(text)}` : `https://wa.me/${normalized}`
}

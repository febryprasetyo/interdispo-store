export type PaymentGroupTag = "QRIS" | "Virtual Account" | "E-Wallet" | "PayLater"

export interface PaymentLogoPreset {
  code: string
  label: string
  group: PaymentGroupTag
  iconFile: string
  shortBadge: string
}

export const PAYMENT_LOGO_PRESETS: PaymentLogoPreset[] = [
  { code: "qris", label: "QRIS", group: "QRIS", iconFile: "qris.svg", shortBadge: "QRIS" },
  { code: "va_bca", label: "BCA", group: "Virtual Account", iconFile: "bca.svg", shortBadge: "BCA" },
  { code: "va_mandiri", label: "Mandiri", group: "Virtual Account", iconFile: "mandiri.svg", shortBadge: "MANDIRI" },
  { code: "va_bni", label: "BNI", group: "Virtual Account", iconFile: "bni.svg", shortBadge: "BNI" },
  { code: "va_bri", label: "BRI", group: "Virtual Account", iconFile: "bri.svg", shortBadge: "BRI" },
  { code: "va_permata", label: "Permata", group: "Virtual Account", iconFile: "permata.svg", shortBadge: "PERMATA" },
  { code: "va_cimb", label: "CIMB Niaga", group: "Virtual Account", iconFile: "cimb-niaga.svg", shortBadge: "CIMB" },
  { code: "va_bsi", label: "BSI", group: "Virtual Account", iconFile: "bsi.svg", shortBadge: "BSI" },
  { code: "va_danamon", label: "Danamon", group: "Virtual Account", iconFile: "danamon.svg", shortBadge: "DANAMON" },
  { code: "va_seabank", label: "SeaBank", group: "Virtual Account", iconFile: "seabank.svg", shortBadge: "SEABANK" },
  { code: "va_saqu", label: "Bank Saqu", group: "Virtual Account", iconFile: "bank-saqu.svg", shortBadge: "SAQU" },
  { code: "va_other", label: "Bank Lainnya", group: "Virtual Account", iconFile: "other.svg", shortBadge: "BANK LAIN" },
  { code: "gopay", label: "GoPay", group: "E-Wallet", iconFile: "gopay.svg", shortBadge: "GOPAY" },
  { code: "shopeepay", label: "ShopeePay", group: "E-Wallet", iconFile: "shopeepay.svg", shortBadge: "SHOPEE" },
  { code: "dana", label: "DANA", group: "E-Wallet", iconFile: "dana.svg", shortBadge: "DANA" },
  { code: "ovo", label: "OVO", group: "E-Wallet", iconFile: "ovo.svg", shortBadge: "OVO" },
  { code: "gopay_later", label: "GoPay Later", group: "PayLater", iconFile: "gopay-later.svg", shortBadge: "GP LATER" },
  { code: "shopee_paylater", label: "SPayLater", group: "PayLater", iconFile: "shopee-paylater.svg", shortBadge: "SPAYLATER" },
]

const PAYMENT_ICON_ALIASES: Record<string, string> = {
  bca: "bca.svg",
  mandiri: "mandiri.svg",
  bni: "bni.svg",
  bri: "bri.svg",
  permata: "permata.svg",
  cimb: "cimb-niaga.svg",
  cimb_niaga: "cimb-niaga.svg",
  bsi: "bsi.svg",
  danamon: "danamon.svg",
  seabank: "seabank.svg",
  bank_saqu: "bank-saqu.svg",
  saqu: "bank-saqu.svg",
  other: "other.svg",
  shopee: "shopeepay.svg",
  spaylater: "shopee-paylater.svg",
}

export function resolveAdminPaymentIconUrl(
  code: string | null | undefined,
  garageAssetsBase: string | null
): string | null {
  if (!code) return null
  const normalized = code.trim().toLowerCase().replace(/[\s-]+/g, "_")
  const preset = PAYMENT_LOGO_PRESETS.find((p) => p.code === normalized)
  const file = preset?.iconFile ?? PAYMENT_ICON_ALIASES[normalized] ?? null
  if (!file) return null
  return garageAssetsBase ? `${garageAssetsBase}/payment/${file}` : `/media/storefront-assets/payment/${file}`
}

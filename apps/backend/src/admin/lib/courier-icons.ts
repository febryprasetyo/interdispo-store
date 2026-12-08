export type CourierServiceType = "Instan" | "Reguler" | "Kargo"

export interface CourierPreset {
  code: string
  label: string
  type: CourierServiceType
  iconFile: string | null
  shortBadge: string
}

export const COURIER_PRESETS: CourierPreset[] = [
  { code: "grab", label: "Grab", type: "Instan", iconFile: "grab.png", shortBadge: "GRAB" },
  { code: "jne", label: "JNE", type: "Reguler", iconFile: "jne.png", shortBadge: "JNE" },
  { code: "sicepat", label: "SiCepat", type: "Reguler", iconFile: "sicepat.png", shortBadge: "SICEPAT" },
  { code: "anteraja", label: "Anteraja", type: "Reguler", iconFile: "anteraja.png", shortBadge: "ANTERAJA" },
  { code: "borzo", label: "Borzo", type: "Instan", iconFile: "borzo.png", shortBadge: "BORZO" },
  { code: "dash_express", label: "Dash Express", type: "Instan", iconFile: "dash_express.png", shortBadge: "DASH" },
  { code: "deliveree", label: "Deliveree", type: "Instan", iconFile: "deliveree.png", shortBadge: "DELIV" },
  { code: "gojek", label: "Gojek", type: "Instan", iconFile: "gojek.png", shortBadge: "GOJEK" },
  { code: "idexpress", label: "IDexpress", type: "Reguler", iconFile: "idexpress.png", shortBadge: "IDEXP" },
  { code: "jnt", label: "J&T", type: "Reguler", iconFile: "jnt.png", shortBadge: "J&T" },
  { code: "jnt_cargo", label: "J&T Cargo", type: "Kargo", iconFile: "jnt_cargo.png", shortBadge: "J&T C" },
  { code: "lalamove", label: "Lalamove", type: "Instan", iconFile: "lalamove.png", shortBadge: "LALA" },
  { code: "lion", label: "Lion Parcel", type: "Reguler", iconFile: "lion.png", shortBadge: "LION" },
  { code: "ninja", label: "Ninja Xpress", type: "Reguler", iconFile: null, shortBadge: "NINJA" },
  { code: "paxel", label: "Paxel", type: "Reguler", iconFile: "paxel.png", shortBadge: "PAXEL" },
  { code: "pos", label: "Pos Indonesia", type: "Reguler", iconFile: "pos.png", shortBadge: "POS" },
  { code: "rara", label: "Rara Delivery", type: "Reguler", iconFile: null, shortBadge: "RARA" },
  { code: "rex", label: "REX", type: "Kargo", iconFile: null, shortBadge: "REX" },
  { code: "rpx", label: "RPX", type: "Reguler", iconFile: "rpx.png", shortBadge: "RPX" },
  { code: "sap", label: "SAP Express", type: "Reguler", iconFile: "sap.png", shortBadge: "SAP" },
  { code: "sentralcargo", label: "Sentral Cargo", type: "Kargo", iconFile: "sentralcargo.png", shortBadge: "SENTRAL" },
  { code: "tiki", label: "TIKI", type: "Reguler", iconFile: "tiki.png", shortBadge: "TIKI" },
  { code: "tlx", label: "TLX", type: "Reguler", iconFile: "tlx.jpg", shortBadge: "TLX" },
  { code: "wahana", label: "Wahana", type: "Reguler", iconFile: "wahana.png", shortBadge: "WAHANA" },
]

const COURIER_ICON_ALIASES: Record<string, string> = {
  gosend: "gojek.png",
  grabexpress: "grab.png",
  "j&t": "jnt.png",
  jt: "jnt.png",
  "jnt-cargo": "jnt_cargo.png",
  jntcargo: "jnt_cargo.png",
  id_express: "idexpress.png",
  "id-express": "idexpress.png",
  posindonesia: "pos.png",
  pos_indonesia: "pos.png",
}

/** Mengambil prefix URL Garage `.../storefront-assets` dari daftar URL aset yang sudah ada. */
export function extractGarageAssetsBase(urls: Array<string | undefined>): string | null {
  for (const url of urls) {
    if (!url) continue
    const idx = url.indexOf("/storefront-assets/")
    if (idx > 0) return url.slice(0, idx + "/storefront-assets".length)
  }
  return null
}

export function resolveAdminCourierIconUrl(
  code: string | null | undefined,
  garageAssetsBase: string | null
): string | null {
  if (!code) return null
  const normalized = code.trim().toLowerCase().replace(/[\s-]+/g, "_")
  const preset = COURIER_PRESETS.find((c) => c.code === normalized)
  const file = preset?.iconFile ?? COURIER_ICON_ALIASES[normalized] ?? null
  if (!file) return null
  return garageAssetsBase ? `${garageAssetsBase}/courier/${file}` : `/static/couriers/${file}`
}

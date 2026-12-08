export type CourierServiceType = "Instan" | "Reguler" | "Kargo"

export interface CourierPreset {
  code: string
  label: string
  type: CourierServiceType
  iconUrl: string | null
  shortBadge: string
}

export const COURIER_PRESETS: CourierPreset[] = [
  { code: "grab", label: "Grab", type: "Instan", iconUrl: "/static/couriers/grab.png", shortBadge: "GRAB" },
  { code: "jne", label: "JNE", type: "Reguler", iconUrl: "/static/couriers/jne.png", shortBadge: "JNE" },
  { code: "sicepat", label: "SiCepat", type: "Reguler", iconUrl: "/static/couriers/sicepat.png", shortBadge: "SICEPAT" },
  { code: "anteraja", label: "Anteraja", type: "Reguler", iconUrl: "/static/couriers/anteraja.png", shortBadge: "ANTERAJA" },
  { code: "borzo", label: "Borzo", type: "Instan", iconUrl: null, shortBadge: "BORZO" },
  { code: "dash_express", label: "Dash Express", type: "Instan", iconUrl: null, shortBadge: "DASH" },
  { code: "deliveree", label: "Deliveree", type: "Instan", iconUrl: null, shortBadge: "DELIV" },
  { code: "gojek", label: "Gojek", type: "Instan", iconUrl: "/static/couriers/gojek.png", shortBadge: "GOJEK" },
  { code: "idexpress", label: "IDexpress", type: "Reguler", iconUrl: "/static/couriers/idexpress.png", shortBadge: "IDEXP" },
  { code: "jnt", label: "J&T", type: "Reguler", iconUrl: "/static/couriers/jnt.png", shortBadge: "J&T" },
  { code: "jnt_cargo", label: "J&T Cargo", type: "Kargo", iconUrl: "/static/couriers/jnt_cargo.png", shortBadge: "J&T C" },
  { code: "lalamove", label: "Lalamove", type: "Instan", iconUrl: null, shortBadge: "LALA" },
  { code: "lion", label: "Lion Parcel", type: "Reguler", iconUrl: null, shortBadge: "LION" },
  { code: "ninja", label: "Ninja Xpress", type: "Reguler", iconUrl: null, shortBadge: "NINJA" },
  { code: "paxel", label: "Paxel", type: "Reguler", iconUrl: "/static/couriers/paxel.png", shortBadge: "PAXEL" },
  { code: "pos", label: "Pos Indonesia", type: "Reguler", iconUrl: "/static/couriers/pos.png", shortBadge: "POS" },
  { code: "rara", label: "Rara Delivery", type: "Reguler", iconUrl: null, shortBadge: "RARA" },
  { code: "rex", label: "REX", type: "Kargo", iconUrl: null, shortBadge: "REX" },
  { code: "rpx", label: "RPX", type: "Reguler", iconUrl: null, shortBadge: "RPX" },
  { code: "sap", label: "SAP Express", type: "Reguler", iconUrl: null, shortBadge: "SAP" },
  { code: "wahana", label: "Wahana", type: "Reguler", iconUrl: null, shortBadge: "WAHANA" },
]

const COURIER_ICON_ALIASES: Record<string, string> = {
  gosend: "/static/couriers/gojek.png",
  grabexpress: "/static/couriers/grab.png",
  "j&t": "/static/couriers/jnt.png",
  jt: "/static/couriers/jnt.png",
  "jnt-cargo": "/static/couriers/jnt_cargo.png",
  jntcargo: "/static/couriers/jnt_cargo.png",
  id_express: "/static/couriers/idexpress.png",
  "id-express": "/static/couriers/idexpress.png",
  posindonesia: "/static/couriers/pos.png",
  pos_indonesia: "/static/couriers/pos.png",
}

export function getAdminCourierIconUrl(code: string | null | undefined): string | null {
  if (!code) return null
  const normalized = code.trim().toLowerCase().replace(/\s+/g, "_")
  const preset = COURIER_PRESETS.find((c) => c.code === normalized)
  if (preset?.iconUrl) return preset.iconUrl
  return COURIER_ICON_ALIASES[normalized] ?? null
}

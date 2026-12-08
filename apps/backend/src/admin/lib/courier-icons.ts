export interface CourierPreset {
  code: string
  label: string
  iconUrl: string
}

export const COURIER_PRESETS: CourierPreset[] = [
  { code: "gojek", label: "Gojek", iconUrl: "/static/couriers/gojek.png" },
  { code: "grab", label: "GrabExpress", iconUrl: "/static/couriers/grab.png" },
  { code: "jne", label: "JNE", iconUrl: "/static/couriers/jne.png" },
  { code: "sicepat", label: "SiCepat", iconUrl: "/static/couriers/sicepat.png" },
  { code: "paxel", label: "Paxel", iconUrl: "/static/couriers/paxel.png" },
  { code: "jnt", label: "J&T Express", iconUrl: "/static/couriers/jnt.png" },
  { code: "jnt_cargo", label: "J&T Cargo", iconUrl: "/static/couriers/jnt_cargo.png" },
  { code: "anteraja", label: "AnterAja", iconUrl: "/static/couriers/anteraja.png" },
  { code: "idexpress", label: "ID Express", iconUrl: "/static/couriers/idexpress.png" },
  { code: "tiki", label: "TIKI", iconUrl: "/static/couriers/tiki.png" },
  { code: "pos", label: "Pos Indonesia", iconUrl: "/static/couriers/pos.png" },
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
  if (preset) return preset.iconUrl
  return COURIER_ICON_ALIASES[normalized] ?? null
}

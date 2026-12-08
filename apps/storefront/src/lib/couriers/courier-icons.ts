const COURIER_ICON_FILES: Record<string, string> = {
  gojek: "gojek.png",
  gosend: "gojek.png",
  grab: "grab.png",
  grabexpress: "grab.png",
  jne: "jne.png",
  sicepat: "sicepat.png",
  paxel: "paxel.png",
  jnt: "jnt.png",
  "j&t": "jnt.png",
  jt: "jnt.png",
  jnt_cargo: "jnt_cargo.png",
  "jnt-cargo": "jnt_cargo.png",
  jntcargo: "jnt_cargo.png",
  anteraja: "anteraja.png",
  idexpress: "idexpress.png",
  id_express: "idexpress.png",
  "id-express": "idexpress.png",
  tiki: "tiki.png",
  pos: "pos.png",
  posindonesia: "pos.png",
  pos_indonesia: "pos.png",
}

/** Mengembalikan path ikon kurir bawaan di `/images/couriers/` berdasarkan kode kurir. */
export function getCourierIconUrl(code: string | null | undefined): string | null {
  if (!code) return null
  const normalized = code.trim().toLowerCase().replace(/\s+/g, "_")
  const file = COURIER_ICON_FILES[normalized]
  return file ? `/images/couriers/${file}` : null
}

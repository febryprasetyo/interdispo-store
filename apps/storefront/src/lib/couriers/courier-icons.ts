const COURIER_ICON_FILES: Record<string, string> = {
  grab: "grab.png",
  grabexpress: "grab.png",
  jne: "jne.png",
  sicepat: "sicepat.png",
  anteraja: "anteraja.png",
  borzo: "borzo.png",
  dash_express: "dash_express.png",
  deliveree: "deliveree.png",
  gojek: "gojek.png",
  gosend: "gojek.png",
  idexpress: "idexpress.png",
  id_express: "idexpress.png",
  jnt: "jnt.png",
  "j&t": "jnt.png",
  jt: "jnt.png",
  jnt_cargo: "jnt_cargo.png",
  jntcargo: "jnt_cargo.png",
  lalamove: "lalamove.png",
  lion: "lion.png",
  paxel: "paxel.png",
  pos: "pos.png",
  posindonesia: "pos.png",
  pos_indonesia: "pos.png",
  rpx: "rpx.png",
  sap: "sap.png",
  sentralcargo: "sentralcargo.png",
  tiki: "tiki.png",
  tlx: "tlx.jpg",
  wahana: "wahana.png",
}

function extractGarageAssetsBase(hintUrl?: string | null): string | null {
  if (!hintUrl) return null
  const idx = hintUrl.indexOf("/storefront-assets/")
  if (idx > 0) return hintUrl.slice(0, idx + "/storefront-assets".length)
  return null
}

/**
 * Mengembalikan URL ikon kurir dari Garage (`.../storefront-assets/courier/<file>`) bila `assetHintUrl`
 * menunjuk ke Garage, atau fallback ke `/images/couriers/<file>`.
 */
export function getCourierIconUrl(
  code: string | null | undefined,
  assetHintUrl?: string | null
): string | null {
  if (!code) return null
  const normalized = code.trim().toLowerCase().replace(/[\s-]+/g, "_")
  const file = COURIER_ICON_FILES[normalized]
  if (!file) return null
  const garageBase = extractGarageAssetsBase(assetHintUrl)
  return garageBase ? `${garageBase}/courier/${file}` : `/images/couriers/${file}`
}

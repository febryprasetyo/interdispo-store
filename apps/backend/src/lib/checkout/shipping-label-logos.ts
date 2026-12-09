import fs from "fs"
import path from "path"
import { storefrontAssetUrl } from "../cms/media-assets"
import { COURIER_LOGO_FILES } from "../cms/store-config"

const EXTRA_COURIER_ALIASES: Record<string, string> = {
  "j&t": "jnt.png",
  "j&t_express": "jnt.png",
  "j&t_cargo": "jnt_cargo.png",
  jt: "jnt.png",
  jnt_express: "jnt.png",
  pos_indonesia: "pos.png",
  sicepat_ekspres: "sicepat.png",
  lion_parcel: "lion.png",
  sap_express: "sap.png",
  sentral_cargo: "sentralcargo.png",
  grab_express: "grab.png",
  go_send: "gojek.png",
}

const dataUriCache = new Map<string, string | null>()

function hasGaragePublicUrl(): boolean {
  return Boolean((process.env.GARAGE_S3_PUBLIC_URL ?? "").trim())
}

function readLocalFileAsDataUri(candidates: string[], mimeType: string): string | null {
  const cacheKey = `${mimeType}:${candidates[0]}`
  if (dataUriCache.has(cacheKey)) {
    return dataUriCache.get(cacheKey) ?? null
  }
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const b64 = fs.readFileSync(candidate).toString("base64")
        const uri = `data:${mimeType};base64,${b64}`
        dataUriCache.set(cacheKey, uri)
        return uri
      }
    } catch {
      // Try next candidate
    }
  }
  dataUriCache.set(cacheKey, null)
  return null
}

function lookupCourierLogoFile(raw: string | null | undefined): string | null {
  if (!raw) return null
  const normalized = raw.trim().toLowerCase().replace(/[\s-]+/g, "_")
  return COURIER_LOGO_FILES[normalized] ?? EXTRA_COURIER_ALIASES[normalized] ?? null
}

/**
 * Resolves the Interdispo brand logo URL for shipping labels (Garage public URL
 * when configured, otherwise cached inline PNG data URI from local backend assets).
 */
export function resolveLabelBrandLogoUrl(): string | null {
  if (hasGaragePublicUrl()) {
    return storefrontAssetUrl("logo-interdispo.png")
  }
  return readLocalFileAsDataUri(
    [
      path.resolve(process.cwd(), "src/lib/notifications/assets/logo-interdispo.png"),
      path.resolve(process.cwd(), "apps/backend/src/lib/notifications/assets/logo-interdispo.png"),
    ],
    "image/png"
  )
}

/**
 * Resolves the courier logo URL for shipping labels by courier code (falling back
 * to courier display name). Uses Garage public URL when configured, otherwise a
 * cached inline data URI from `static/couriers/`.
 */
export function resolveLabelCourierLogoUrl(
  courierCode: string | null | undefined,
  courierName?: string | null
): string | null {
  const file = lookupCourierLogoFile(courierCode) ?? lookupCourierLogoFile(courierName)
  if (!file) return null

  if (hasGaragePublicUrl()) {
    return storefrontAssetUrl(`courier/${file}`)
  }

  const mimeType = file.endsWith(".jpg") || file.endsWith(".jpeg") ? "image/jpeg" : "image/png"
  return readLocalFileAsDataUri(
    [
      path.resolve(process.cwd(), "static/couriers", file),
      path.resolve(process.cwd(), "apps/backend/static/couriers", file),
    ],
    mimeType
  )
}

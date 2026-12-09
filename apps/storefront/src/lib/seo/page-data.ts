import { cache } from "react"
import { storefrontServerApi } from "@/lib/api/server"

export const SERVED_AREAS = ["Jakarta", "Bekasi", "Indonesia"]

/** Per-request cached shell + settings, shared by generateMetadata and the page render. */
export const getSeoShell = cache(async () => {
  const [shellCms, storeSettings] = await Promise.all([
    storefrontServerApi.getCmsShell(),
    storefrontServerApi.getStoreSettings(),
  ])
  return { shellCms, branding: shellCms.branding ?? storeSettings.branding }
})

export const getSeoStoreLocation = cache(() => storefrontServerApi.getStoreLocation())

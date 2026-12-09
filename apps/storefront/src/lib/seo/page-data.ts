import { cache } from "react"
import { storefrontServerApi } from "@/lib/api/server"

export const SERVED_AREAS = ["Jakarta", "Bekasi", "Indonesia"]

/** Single per-request fetch of shell data, shared by the root layout and page-level SEO. */
export const getShellBootstrap = cache(async () =>
  Promise.all([
    storefrontServerApi.getCmsShell(),
    storefrontServerApi.getCategories(),
    storefrontServerApi.getStoreConfig(),
    storefrontServerApi.getStoreSettings(),
  ])
)

export const getSeoShell = cache(async () => {
  const [shellCms, , , storeSettings] = await getShellBootstrap()
  return { shellCms, storeSettings, branding: shellCms.branding ?? storeSettings.branding }
})

export const getSeoStoreLocation = cache(() => storefrontServerApi.getStoreLocation())

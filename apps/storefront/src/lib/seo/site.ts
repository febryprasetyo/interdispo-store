import { storefrontServerApi } from "@/lib/api/server"

const DEFAULT_SITE_URL = "https://www.interdispo.co.id"

export type CmsEnvironment = "production" | "sandbox" | undefined | null

/** Canonical origin without trailing slash. Read at call time so runtime env changes apply. */
export function getSiteUrl(): string {
  const raw = process.env.SITE_URL?.trim()
  return (raw || DEFAULT_SITE_URL).replace(/\/+$/, "")
}

/** Convenience constant for the interface contract; prefer getSiteUrl() where env may change at runtime. */
export const SITE_URL: string = getSiteUrl()

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`
  return `${getSiteUrl()}${normalized}`
}

/** Fail closed: indexable only when SITE_ENV=production and the CMS reports "production". */
export function isIndexable(cmsEnvironment: CmsEnvironment): boolean {
  return process.env.SITE_ENV === "production" && cmsEnvironment === "production"
}

export async function getIndexability(): Promise<boolean> {
  try {
    const shell = await storefrontServerApi.getCmsShell()
    return isIndexable(shell.environment)
  } catch {
    return false
  }
}

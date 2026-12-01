/**
 * Centralized SPA navigation utilities for the Interdispo Admin dashboard.
 */
export const LOCATION_EVENT = "interdispo:locationchange"

/**
 * Normalize an admin pathname by trimming trailing slashes (except root "/").
 */
export function normalizeAdminPath(path: string): string {
  const clean = path.split("?")[0].split("#")[0]
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1)
  }
  return clean || "/"
}

export interface NavigateAdminOptions {
  /** Skip navigation when the normalized pathname already matches `href`. */
  skipIfSame?: boolean
  /** Use `history.replaceState` instead of `pushState`. */
  replace?: boolean
}

/**
 * Navigate between Medusa Admin SPA routes and notify custom widgets (e.g. sidebar).
 */
export function navigateAdmin(
  href: string,
  options: NavigateAdminOptions = {}
): void {
  if (typeof window === "undefined") return
  if (
    options.skipIfSame &&
    normalizeAdminPath(window.location.pathname) === normalizeAdminPath(href)
  ) {
    return
  }

  if (options.replace) {
    window.history.replaceState({}, "", href)
  } else {
    window.history.pushState({}, "", href)
  }

  window.dispatchEvent(new PopStateEvent("popstate"))
  window.dispatchEvent(new Event(LOCATION_EVENT))
}

import { fetchCurrentAdminAccess, getAdminLandingRoute } from "./admin-access"
import { navigateAdmin, normalizeAdminPath } from "./admin-navigation"

/**
 * Medusa's dashboard always sends `/app` to its own order list (`/app/orders`). Staff without
 * module.orders (e.g. Staf Gudang) then hit a 403 error page when they type the bare admin URL.
 *
 * This module runs once when the admin extensions load (imported for its side effect by the login
 * and sidebar widgets) and sends the user to their role landing route instead:
 * - `/app` opened directly -> landing route for every role (same as after login);
 * - `/app/orders` (Medusa list) without module.orders -> landing route.
 * Order detail pages (`/app/orders/:id`) are left untouched.
 */
const ROOT_PATHS = new Set(["/app", "/"])
const CORE_ORDER_LIST = "/app/orders"

let enteredViaRoot = false
let checking = false

async function redirectIfNeeded(): Promise<void> {
  if (checking) return
  const path = normalizeAdminPath(window.location.pathname)
  const isRoot = ROOT_PATHS.has(path)
  const isCoreOrderList = path === CORE_ORDER_LIST
  if (!isRoot && !isCoreOrderList) {
    enteredViaRoot = false
    return
  }

  checking = true
  try {
    const me = await fetchCurrentAdminAccess(false)
    if (!me) return // not signed in: Medusa shows the login screen
    const canOrders = Boolean(me.access.permissions["module.orders"])
    const shouldRedirect = isRoot || enteredViaRoot || !canOrders
    enteredViaRoot = false
    // Re-read the path: the router may have moved on while access was loading
    const current = normalizeAdminPath(window.location.pathname)
    if (!shouldRedirect || (!ROOT_PATHS.has(current) && current !== CORE_ORDER_LIST)) return
    const landing = getAdminLandingRoute(me.access)
    if (normalizeAdminPath(landing) !== current) {
      navigateAdmin(landing, { replace: true })
    }
  } finally {
    checking = false
  }
}

function installLandingRedirect(): void {
  if (typeof window === "undefined") return
  const flagged = window as unknown as { __interdispoLandingRedirect?: boolean }
  if (flagged.__interdispoLandingRedirect) return
  flagged.__interdispoLandingRedirect = true

  enteredViaRoot = ROOT_PATHS.has(normalizeAdminPath(window.location.pathname))

  const schedule = () => {
    window.setTimeout(() => void redirectIfNeeded(), 0)
  }
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method]
    window.history[method] = function patched(this: History, ...args: Parameters<History["pushState"]>) {
      const result = original.apply(this, args)
      schedule()
      return result
    }
  }
  window.addEventListener("popstate", schedule)
  schedule()
}

installLandingRedirect()

export {}

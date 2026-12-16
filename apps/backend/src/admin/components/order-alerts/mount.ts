import { createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { LOCATION_EVENT } from "../../lib/admin-navigation"
import { OrderAlertEngine } from "./alert-engine"
import { OrderAlertCenter } from "./order-alert-center"

function isAuthRoute(pathname: string): boolean {
  return /\/(login|reset-password|invite)(\/|$)/.test(pathname)
}

/**
 * Mounts the order notifier once per page in its own root on <body>, so it stays on screen
 * across every admin route, and unmounts it on the sign-in screens (which stops polling).
 */
export function bootstrapOrderAlerts(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return
  const win = window as unknown as { __interdispoOrderAlertsBootstrapped?: boolean }
  if (win.__interdispoOrderAlertsBootstrapped) return
  win.__interdispoOrderAlertsBootstrapped = true

  const engine = new OrderAlertEngine()
  let root: Root | null = null
  let container: HTMLDivElement | null = null

  const sync = () => {
    const onAuth = isAuthRoute(window.location.pathname)
    if (onAuth && root) {
      root.unmount()
      container?.remove()
      root = null
      container = null
      return
    }
    if (!onAuth && !root && document.body) {
      container = document.createElement("div")
      container.setAttribute("data-interdispo-order-alerts-root", "true")
      document.body.appendChild(container)
      root = createRoot(container)
      root.render(createElement(OrderAlertCenter, { engine }))
    }
  }

  window.addEventListener("popstate", sync)
  window.addEventListener(LOCATION_EVENT, sync)
  if (document.body) sync()
  else window.addEventListener("DOMContentLoaded", sync, { once: true })
}

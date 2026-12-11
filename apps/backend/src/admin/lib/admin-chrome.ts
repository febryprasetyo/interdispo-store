import { fetchCurrentAdminAccess, getAdminLandingRoute } from "./admin-access"
import { LOCATION_EVENT, navigateAdmin, normalizeAdminPath } from "./admin-navigation"
import { injectEnvironmentSection } from "./environment-menu"

/**
 * Interdispo branding + clean-up of Medusa's admin chrome. Runs once when the admin extensions load
 * (imported for its side effect by the login and sidebar widgets):
 * - page title: "Medusa" -> "Interdispo";
 * - user menu: hides Dokumentasi, Catatan Perubahan and Pintasan;
 * - store menu: "Pengaturan toko" + Environment switch (Production/Sandbox) only for Super Admin
 *   (route redirect for everyone else);
 * - sidebar header: Interdispo wordmark instead of avatar + store name; the store menu that opens
 *   on click shows the Interdispo favicon icon instead of the letter avatar.
 * Logo assets come from window.__INTERDISPO_BRAND__ (injected into index.html by medusa-config.ts).
 * Only data attributes / CSS variables are added to Medusa's React nodes, never child nodes.
 */
const HIDDEN_USER_MENU_LABELS = new Set([
  "dokumentasi",
  "documentation",
  "catatan perubahan",
  "changelog",
  "pintasan",
  "shortcuts",
])
const STORE_SETTINGS_LABELS = new Set(["pengaturan toko", "store settings"])
const STORE_MENU_HEADER_LABELS = new Set(["toko", "store"])
const STORE_SETTINGS_PATH = "/app/settings/store"

let isSuperAdmin: boolean | null = null

function textOf(el: Element): string {
  return (el.textContent ?? "").trim().toLowerCase()
}

function applyBrandVariables(): void {
  const brand = (window as unknown as { __INTERDISPO_BRAND__?: { logo?: string; icon?: string } })
    .__INTERDISPO_BRAND__
  const root = document.documentElement.style
  if (brand?.logo) root.setProperty("--id-brand-logo", `url("${brand.logo}")`)
  if (brand?.icon) root.setProperty("--id-brand-icon", `url("${brand.icon}")`)
}

function brandTitle(): void {
  const current = document.title
  if (/medusa/i.test(current)) {
    const next = current.replace(/medusa/gi, "Interdispo")
    if (next !== current) document.title = next
  }
}

function cleanMenus(): void {
  document.querySelectorAll<HTMLElement>('[role="menuitem"]').forEach((item) => {
    const label = textOf(item)
    const hideUserItem = HIDDEN_USER_MENU_LABELS.has(label)
    const hideStoreSettings = STORE_SETTINGS_LABELS.has(label) && isSuperAdmin !== true
    const shouldHide = hideUserItem || hideStoreSettings
    if (shouldHide && item.dataset.interdispoHidden !== "true") {
      item.dataset.interdispoHidden = "true"
    } else if (!shouldHide && item.dataset.interdispoHidden === "true") {
      delete item.dataset.interdispoHidden
    }
  })

  // Store menu header avatar (letter "I") -> Interdispo icon
  document.querySelectorAll<HTMLElement>('[role="menu"]').forEach((menu) => {
    const isStoreMenu = Array.from(menu.querySelectorAll("*")).some(
      (el) => el.children.length === 0 && STORE_MENU_HEADER_LABELS.has(textOf(el))
    )
    if (!isStoreMenu) return
    const avatar = menu.querySelector<HTMLElement>('span[class*="shadow-borders-base"]')
    if (avatar && avatar.dataset.interdispoStoreAvatar !== "true") {
      avatar.dataset.interdispoStoreAvatar = "true"
    }
    if (isSuperAdmin === true) {
      injectEnvironmentSection(menu, syncChrome)
    }
  })
}

function brandSidebarHeader(): void {
  document.querySelectorAll<HTMLElement>("aside").forEach((aside) => {
    const trigger = aside.querySelector<HTMLElement>(
      '[class*="sticky"][class*="top-0"] button[aria-haspopup="menu"]'
    )
    if (trigger && trigger.dataset.interdispoStoreTrigger !== "true") {
      trigger.dataset.interdispoStoreTrigger = "true"
      trigger.setAttribute("aria-label", "Interdispo")
    }
  })
}

function guardStoreSettingsRoute(): void {
  if (isSuperAdmin !== false) return
  const path = normalizeAdminPath(window.location.pathname)
  if (path === STORE_SETTINGS_PATH || path.startsWith(`${STORE_SETTINGS_PATH}/`)) {
    void fetchCurrentAdminAccess(false).then((me) => {
      navigateAdmin(getAdminLandingRoute(me?.access), { replace: true })
    })
  }
}

function syncChrome(): void {
  brandTitle()
  cleanMenus()
  brandSidebarHeader()
  guardStoreSettingsRoute()
}

async function refreshAccess(): Promise<void> {
  if (/\/login(\/|$)/.test(window.location.pathname)) return
  const me = await fetchCurrentAdminAccess(false)
  if (me) {
    isSuperAdmin = me.access.isSuperAdmin
    syncChrome()
  }
}

function installAdminChrome(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return
  const flagged = window as unknown as { __interdispoAdminChrome?: boolean }
  if (flagged.__interdispoAdminChrome) return
  flagged.__interdispoAdminChrome = true

  applyBrandVariables()
  brandTitle()

  let scheduled = false
  const schedule = () => {
    if (scheduled) return
    scheduled = true
    window.requestAnimationFrame(() => {
      scheduled = false
      syncChrome()
    })
  }

  const start = () => {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true })
    new MutationObserver(brandTitle).observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    })
    syncChrome()
    void refreshAccess()
  }

  const onNavigate = () => {
    schedule()
    if (isSuperAdmin === null) void refreshAccess()
  }
  window.addEventListener("popstate", onNavigate)
  window.addEventListener(LOCATION_EVENT, onNavigate)

  if (document.body) start()
  else document.addEventListener("DOMContentLoaded", start, { once: true })
}

installAdminChrome()

export {}

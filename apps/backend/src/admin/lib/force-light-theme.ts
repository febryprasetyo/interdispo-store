/**
 * Interdispo Admin is light-mode only.
 *
 * Medusa's dashboard ThemeProvider reads `medusa_admin_theme` from localStorage (default "system",
 * i.e. follows the OS) and toggles the `dark` class on <html>. This module runs once when the admin
 * extensions are loaded (imported for its side effect by the login and sidebar widgets) and:
 * - persists "light" before the ThemeProvider reads it, and keeps it "light" if anything writes it;
 * - strips `dark` from <html> whenever it is added;
 * - hides the "Theme" entry in Medusa's user menu so the option is not offered.
 */
const THEME_KEY = "medusa_admin_theme"
const THEME_MENU_LABELS = new Set(["theme", "tema"])

function persistLight(): void {
  try {
    if (window.localStorage.getItem(THEME_KEY) !== "light") {
      window.localStorage.setItem(THEME_KEY, "light")
    }
  } catch {
    // Storage unavailable (private mode): the class observer below still enforces light mode
  }
}

function enforceLightClass(html: HTMLElement): void {
  if (html.classList.contains("dark")) {
    html.classList.remove("dark")
  }
  if (!html.classList.contains("light")) {
    html.classList.add("light")
  }
  if (html.style.colorScheme !== "light") {
    html.style.colorScheme = "light"
  }
}

function hideThemeMenuEntries(root: ParentNode): void {
  const items = root.querySelectorAll<HTMLElement>('[role="menuitem"]')
  items.forEach((item) => {
    if (item.dataset.interdispoThemeHidden) return
    const label = item.textContent?.trim().toLowerCase() ?? ""
    if (THEME_MENU_LABELS.has(label)) {
      item.style.display = "none"
      item.dataset.interdispoThemeHidden = "true"
    }
  })
}

function installLightThemeLock(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return
  const flagged = window as unknown as { __interdispoLightThemeLock?: boolean }
  if (flagged.__interdispoLightThemeLock) return
  flagged.__interdispoLightThemeLock = true

  persistLight()

  try {
    const storageProto = Object.getPrototypeOf(window.localStorage) as Storage
    const originalSetItem = storageProto.setItem
    storageProto.setItem = function setItem(this: Storage, key: string, value: string) {
      return originalSetItem.call(this, key, key === THEME_KEY ? "light" : value)
    }
  } catch {
    // Ignore: class enforcement still applies
  }

  const html = document.documentElement
  enforceLightClass(html)
  new MutationObserver(() => enforceLightClass(html)).observe(html, {
    attributes: true,
    attributeFilter: ["class", "style"],
  })

  const startMenuObserver = () => {
    hideThemeMenuEntries(document.body)
    new MutationObserver(() => hideThemeMenuEntries(document.body)).observe(document.body, {
      childList: true,
      subtree: true,
    })
  }
  if (document.body) {
    startMenuObserver()
  } else {
    document.addEventListener("DOMContentLoaded", startMenuObserver, { once: true })
  }
}

installLightThemeLock()

export {}

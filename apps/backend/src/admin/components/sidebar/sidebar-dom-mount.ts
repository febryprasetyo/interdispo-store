import { createElement, type ComponentType } from "react"
import { createRoot, type Root } from "react-dom/client"
import { LOCATION_EVENT } from "../../lib/admin-navigation"

interface MountedSidebarRecord {
  root: Root
  container: HTMLDivElement
}

function isAuthRoute(pathname: string): boolean {
  return /\/(login|reset-password|invite)(\/|$)/.test(pathname)
}

export function ensureHistoryListenerPatched(): void {
  if (typeof window === "undefined") return
  const win = window as unknown as {
    __interdispoHistoryPatched?: boolean
  }
  if (win.__interdispoHistoryPatched) return
  win.__interdispoHistoryPatched = true

  const origPushState = window.history.pushState.bind(window.history)
  const origReplaceState = window.history.replaceState.bind(window.history)

  window.history.pushState = function patchedPushState(
    data: unknown,
    unused: string,
    url?: string | URL | null
  ) {
    origPushState(data, unused, url)
    window.dispatchEvent(new Event(LOCATION_EVENT))
  }

  window.history.replaceState = function patchedReplaceState(
    data: unknown,
    unused: string,
    url?: string | URL | null
  ) {
    origReplaceState(data, unused, url)
    window.dispatchEvent(new Event(LOCATION_EVENT))
  }
}

export function bootstrapInterdispoSidebar(SidebarComponent: ComponentType): void {
  if (typeof window === "undefined" || typeof document === "undefined") return

  const win = window as unknown as {
    __interdispoSidebarBootstrapped?: boolean
  }
  if (win.__interdispoSidebarBootstrapped) return
  win.__interdispoSidebarBootstrapped = true

  ensureHistoryListenerPatched()

  const mountedAsides = new Map<HTMLElement, MountedSidebarRecord>()

  const unmountAside = (aside: HTMLElement, record: MountedSidebarRecord) => {
    try {
      record.root.unmount()
    } catch {
      // Ignore unmount race during Medusa layout transitions
    }
    if (record.container.isConnected) {
      record.container.remove()
    }
    if (aside.isConnected) {
      aside.removeAttribute("data-interdispo-sidebar-mounted")
    }
    mountedAsides.delete(aside)
  }

  const cleanupDisconnected = () => {
    for (const [aside, record] of mountedAsides.entries()) {
      if (!aside.isConnected || !record.container.isConnected) {
        unmountAside(aside, record)
      }
    }
  }

  const unmountAll = () => {
    for (const [aside, record] of mountedAsides.entries()) {
      unmountAside(aside, record)
    }
  }

  const mountIntoAside = (aside: HTMLElement) => {
    if (
      aside.getAttribute("data-interdispo-ignore-sidebar") === "true" ||
      aside.closest('[data-interdispo-login-screen="true"]')
    ) {
      return
    }

    if (
      mountedAsides.has(aside) &&
      aside.querySelector('[data-interdispo-sidebar-root="true"]')
    ) {
      return
    }

    const bottomSticky = aside.querySelector<HTMLElement>(
      '[class*="sticky"][class*="bottom-0"]'
    )
    const topSticky = aside.querySelector<HTMLElement>(
      '[class*="sticky"][class*="top-0"]'
    )
    const nativeNav = aside.querySelector<HTMLElement>(
      'nav:not([data-interdispo-nav="true"])'
    )

    // Only mount into Medusa's real layout sidebar, never arbitrary <aside> elements
    if (!bottomSticky && !topSticky && !nativeNav) {
      return
    }

    aside.setAttribute("data-interdispo-sidebar-mounted", "true")

    const hostParent =
      bottomSticky?.parentElement ??
      topSticky?.parentElement ??
      (aside.firstElementChild instanceof HTMLElement
        ? aside.firstElementChild
        : aside)

    // Tag Medusa's native middle nav/utility siblings so CSS hides them cleanly
    // while keeping the sticky top store header and sticky bottom user menu intact.
    for (const child of Array.from(hostParent.children)) {
      if (!(child instanceof HTMLElement)) continue
      if (child === bottomSticky || child === topSticky) continue
      if (child.getAttribute("data-interdispo-sidebar-root") === "true") continue
      if (child.contains(bottomSticky) || child.contains(topSticky)) {
        continue
      }
      child.setAttribute("data-interdispo-native-nav", "true")
    }

    let container = hostParent.querySelector<HTMLDivElement>(
      ':scope > [data-interdispo-sidebar-root="true"]'
    )
    if (!container) {
      container = document.createElement("div")
      container.setAttribute("data-interdispo-sidebar-root", "true")

      if (bottomSticky && bottomSticky.parentElement === hostParent) {
        hostParent.insertBefore(container, bottomSticky)
      } else {
        hostParent.appendChild(container)
      }
    }

    const root = createRoot(container)
    root.render(createElement(SidebarComponent))
    mountedAsides.set(aside, { root, container })
  }

  const syncSidebars = () => {
    if (isAuthRoute(window.location.pathname)) {
      unmountAll()
      return
    }
    cleanupDisconnected()
    const asides = document.querySelectorAll<HTMLElement>("aside")
    asides.forEach((aside) => mountIntoAside(aside))
  }

  syncSidebars()

  window.addEventListener("popstate", syncSidebars)
  window.addEventListener(LOCATION_EVENT, syncSidebars)

  const observer = new MutationObserver(() => {
    syncSidebars()
  })

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true })
  } else {
    window.addEventListener(
      "DOMContentLoaded",
      () => {
        syncSidebars()
        if (document.body) {
          observer.observe(document.body, { childList: true, subtree: true })
        }
      },
      { once: true }
    )
  }
}

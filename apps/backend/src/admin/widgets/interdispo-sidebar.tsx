import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { MouseEvent } from "react"
import { Fragment, useEffect, useMemo, useState } from "react"
import { useAdminAccess } from "../lib/admin-access"
import { LOCATION_EVENT, navigateAdmin } from "../lib/admin-navigation"
import "../lib/force-light-theme"
import "../lib/landing-redirect"
import "../lib/admin-chrome"
import "../styles/interdispo-admin.css"
import {
  DASHBOARD_ITEM,
  filterNavGroupsByAccess,
  findActiveGroupId,
  isRouteActive,
  NAV_GROUPS,
  renderGroupIcon,
} from "../components/sidebar/nav-config"
import {
  bootstrapInterdispoSidebar,
  ensureHistoryListenerPatched,
} from "../components/sidebar/sidebar-dom-mount"
import {
  ChevronRightIcon,
  DashboardIcon,
} from "../components/sidebar/sidebar-icons"

const STORE_SETTINGS_HREF = "/app/settings/store"

let persistedOpenGroupId: string | null | undefined = undefined

const InterdispoCollapsibleSidebar = () => {
  const { access, loading: accessLoading, can, roleBadgeLabel } = useAdminAccess()

  const visibleGroups = useMemo(() => {
    if (accessLoading || !access) {
      return []
    }
    // "Pengaturan Toko" (store settings) is reserved for Super Admin
    return filterNavGroupsByAccess(NAV_GROUPS, can)
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => item.href !== STORE_SETTINGS_HREF || access.isSuperAdmin
        ),
      }))
      .filter((group) => group.items.length > 0)
  }, [accessLoading, access, can])

  const showDashboardLink = useMemo(
    () =>
      !accessLoading &&
      Boolean(access) &&
      can(DASHBOARD_ITEM.requiredPermission),
    [accessLoading, access, can]
  )

  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== "undefined" ? window.location.pathname : "/app/overview"
  )

  const [openGroupId, setOpenGroupId] = useState<string | null>(() => {
    const initialPath =
      typeof window !== "undefined" ? window.location.pathname : "/app/overview"
    const activeGroupId = findActiveGroupId(initialPath)

    if (activeGroupId !== null) {
      persistedOpenGroupId = activeGroupId
      return activeGroupId
    }
    if (persistedOpenGroupId !== undefined) {
      return persistedOpenGroupId
    }
    persistedOpenGroupId = null
    return null
  })

  useEffect(() => {
    ensureHistoryListenerPatched()

    const handleLocationChange = () => {
      setPathname(window.location.pathname)
    }

    window.addEventListener("popstate", handleLocationChange)
    window.addEventListener(LOCATION_EVENT, handleLocationChange)

    return () => {
      window.removeEventListener("popstate", handleLocationChange)
      window.removeEventListener(LOCATION_EVENT, handleLocationChange)
    }
  }, [])

  useEffect(() => {
    const activeGroupId = findActiveGroupId(pathname, visibleGroups)
    if (activeGroupId !== null) {
      persistedOpenGroupId = activeGroupId
      setOpenGroupId(activeGroupId)
    } else if (isRouteActive(pathname, DASHBOARD_ITEM.href)) {
      persistedOpenGroupId = null
      setOpenGroupId(null)
    }
  }, [pathname, visibleGroups])

  const handleLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return
    }
    event.preventDefault()
    navigateAdmin(href, { skipIfSame: true })
  }

  const toggleGroup = (groupId: string) => {
    setOpenGroupId((prev) => {
      const next = prev === groupId ? null : groupId
      persistedOpenGroupId = next
      return next
    })
  }

  const isDashboardActive = isRouteActive(pathname, DASHBOARD_ITEM.href)

  return (
    <nav
      data-interdispo-nav="true"
      aria-label="Navigasi Utama Interdispo"
      className="interdispo-tree-nav"
    >
      {access ? (
        <div
          className="mx-2 mb-2 px-2.5 py-1.5 rounded-md text-[11px] font-semibold flex items-center justify-between gap-2"
          style={{
            backgroundColor: "rgba(4, 137, 135, 0.16)",
            border: "1px solid rgba(5, 178, 176, 0.35)",
            color: "var(--id-sidebar-text)",
          }}
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-[#05b2b0] shrink-0" />
            <span className="truncate">{roleBadgeLabel}</span>
          </span>
        </div>
      ) : null}

      {showDashboardLink ? (
        <a
          href={DASHBOARD_ITEM.href}
          onClick={(e) => handleLinkClick(e, DASHBOARD_ITEM.href)}
          aria-current={isDashboardActive ? "page" : undefined}
          className={`interdispo-tree-top-link${isDashboardActive ? " active" : ""}`}
        >
          <span className="interdispo-tree-icon" aria-hidden="true">
            <DashboardIcon />
          </span>
          <span>{DASHBOARD_ITEM.label}</span>
        </a>
      ) : null}

      {visibleGroups.map((group, idx) => {
        const isOpen = openGroupId === group.id
        const hasActiveChild = group.items.some((item) =>
          isRouteActive(pathname, item.href)
        )

        return (
          <div key={group.id} className="interdispo-tree-group">
            {group.dividerBefore && (idx > 0 || showDashboardLink) ? (
              <hr className="interdispo-tree-divider" />
            ) : null}

            <button
              type="button"
              onClick={() => toggleGroup(group.id)}
              aria-expanded={isOpen}
              data-has-active={hasActiveChild ? "true" : "false"}
              className="interdispo-tree-group-trigger"
            >
              <span className="interdispo-tree-group-label">
                <span className="interdispo-tree-icon" aria-hidden="true">
                  {renderGroupIcon(group.icon)}
                </span>
                <span>{group.label}</span>
              </span>
              <span
                className="interdispo-tree-chevron"
                data-open={isOpen ? "true" : "false"}
                aria-hidden="true"
              >
                <ChevronRightIcon />
              </span>
            </button>

            {isOpen ? (
              <div className="interdispo-tree-children" role="group">
                {group.items.map((item, itemIdx) => {
                  const isActive = isRouteActive(pathname, item.href)
                  const prevSection = itemIdx > 0 ? group.items[itemIdx - 1].section : undefined
                  const heading = item.section && item.section !== prevSection ? item.section : null
                  return (
                    <Fragment key={item.href}>
                    {heading ? (
                      <span className="interdispo-tree-section" role="presentation">
                        {heading}
                      </span>
                    ) : null}
                    <a
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      aria-current={isActive ? "page" : undefined}
                      className={`interdispo-tree-child-link${isActive ? " active" : ""}`}
                    >
                      {item.label}
                    </a>
                    </Fragment>
                  )
                })}
              </div>
            ) : null}
          </div>
        )
      })}
    </nav>
  )
}

if (typeof window !== "undefined") {
  bootstrapInterdispoSidebar(InterdispoCollapsibleSidebar)
}

const InterdispoSidebarWidget = () => {
  return null
}

export const config = defineWidgetConfig({
  zone: "order.list.before",
})

export default InterdispoSidebarWidget

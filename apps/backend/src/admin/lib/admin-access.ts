import { useCallback, useEffect, useState } from "react"
import type {
  EffectiveAccessResult,
  InterdispoRole,
  ModulePermissionKey,
  PermissionKey,
  RbacMeResponse,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

const ROLE_DISPLAY_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin_cs: "Admin CS & Order",
  warehouse_staff: "Staf Gudang",
}

const LANDING_ROUTE_PRIORITY: Array<{
  permission: ModulePermissionKey
  route: string
}> = [
  { permission: "module.dashboard", route: "/app/overview" },
  { permission: "module.orders", route: "/app/interdispo-orders" },
  { permission: "module.shipping", route: "/app/shipping" },
  { permission: "module.inventory", route: "/app/interdispo-inventory" },
  { permission: "module.returns", route: "/app/returns" },
  { permission: "module.products", route: "/app/catalog-products" },
  { permission: "module.customers", route: "/app/interdispo-customers" },
  { permission: "module.promotions", route: "/app/interdispo-promotions" },
  { permission: "module.store_settings", route: "/app/settings/store" },
  { permission: "module.storefront_cms", route: "/app/cms/hero-slider" },
  { permission: "module.team_access", route: "/app/settings/team-access" },
]

let cachedMe: RbacMeResponse | null = null
let inFlightPromise: Promise<RbacMeResponse | null> | null = null
const listeners = new Set<(next: RbacMeResponse | null) => void>()

function notifyListeners(next: RbacMeResponse | null) {
  cachedMe = next
  for (const listener of listeners) {
    listener(next)
  }
}

export async function fetchCurrentAdminAccess(
  force = false
): Promise<RbacMeResponse | null> {
  if (!force && cachedMe) {
    return cachedMe
  }
  if (!force && inFlightPromise) {
    return inFlightPromise
  }

  inFlightPromise = (async () => {
    try {
      const res = await fetch("/admin/rbac/me", {
        credentials: "include",
      })
      if (!res.ok) {
        notifyListeners(null)
        return null
      }
      const data = (await res.json()) as RbacMeResponse
      notifyListeners(data)
      return data
    } catch {
      return cachedMe
    } finally {
      inFlightPromise = null
    }
  })()

  return inFlightPromise
}

export function getAdminLandingRoute(
  access: EffectiveAccessResult | null | undefined
): string {
  if (!access) {
    return "/app/overview"
  }
  for (const item of LANDING_ROUTE_PRIORITY) {
    if (access.permissions[item.permission]) {
      return item.route
    }
  }
  return "/app/interdispo-orders"
}

export const getDefaultLandingRoute = getAdminLandingRoute

export function formatRoleBadgeLabel(
  access: EffectiveAccessResult | null | undefined
): string {
  if (!access) return "Staf Operasional"
  const base = access.roleLabel || ROLE_DISPLAY_LABELS[access.role] || "Staf Operasional"
  return access.hasCustomOverrides ? `${base} (+Custom)` : base
}

/**
 * Wrapper around fetch that automatically refreshes RBAC state when a 403 RBAC_FORBIDDEN arrives.
 */
export async function rbacFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const response = await fetch(input, {
    credentials: "include",
    ...init,
  })
  if (response.status === 403) {
    void fetchCurrentAdminAccess(true)
  }
  return response
}

export function useAdminAccess() {
  const [me, setMe] = useState<RbacMeResponse | null>(cachedMe)
  const [loading, setLoading] = useState<boolean>(cachedMe === null)

  useEffect(() => {
    listeners.add(setMe)
    if (!cachedMe) {
      setLoading(true)
      void fetchCurrentAdminAccess(false).finally(() => setLoading(false))
    } else {
      setLoading(false)
    }

    return () => {
      listeners.delete(setMe)
    }
  }, [])

  const refreshAccess = useCallback(async () => {
    setLoading(true)
    try {
      return await fetchCurrentAdminAccess(true)
    } finally {
      setLoading(false)
    }
  }, [])

  const can = useCallback(
    (permission: PermissionKey): boolean => {
      if (!me?.access) {
        return false
      }
      return Boolean(me.access.permissions[permission])
    },
    [me]
  )

  return {
    me,
    access: me?.access ?? null,
    loading,
    can,
    refreshAccess,
    landingRoute: getAdminLandingRoute(me?.access),
    roleBadgeLabel: formatRoleBadgeLabel(me?.access),
  }
}

import type { ReactNode } from "react"
import type { ModulePermissionKey } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../lib/admin-access"
import { SpinnerIcon } from "../ui/admin-icons"
import { AccessDeniedView } from "./access-denied-view"

export interface RoutePermissionGuardProps {
  requiredPermission: ModulePermissionKey
  children: ReactNode
}

/**
 * Wraps custom Admin routes and blocks unauthorized staff with a 403 screen.
 */
export function RoutePermissionGuard({
  requiredPermission,
  children,
}: RoutePermissionGuardProps) {
  const { loading, can, landingRoute, roleBadgeLabel } = useAdminAccess()

  if (loading) {
    return (
      <div
        className="w-full py-16 flex items-center justify-center gap-2.5 text-xs font-medium"
        style={{ color: "var(--id-text-muted)" }}
      >
        <SpinnerIcon className="w-4 h-4 animate-spin" />
        <span>Memverifikasi hak akses modul...</span>
      </div>
    )
  }

  if (!can(requiredPermission)) {
    return (
      <AccessDeniedView
        landingRoute={landingRoute}
        roleBadgeLabel={roleBadgeLabel}
        requiredPermission={requiredPermission}
      />
    )
  }

  return <>{children}</>
}

import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type {
  EffectiveAccessResult,
  InterdispoRole,
  PermissionKey,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getUserEffectiveAccess } from "../lib/rbac-store"

type AccessLookup = (
  userId: string
) => Promise<{ access: EffectiveAccessResult } | null>

interface AuthContextLike {
  actor_id?: string
}

export interface PermissionMiddlewareOptions {
  methods?: string[]
  exemptUsersMe?: boolean
}

function isAdminUsersMeRead(req: MedusaRequest): boolean {
  const r = req as unknown as {
    method?: string
    originalUrl?: string
    url?: string
    baseUrl?: string
    path?: string
    params?: Record<string, string>
  }
  const method = (r.method || "").toUpperCase()
  if (method !== "GET" && method !== "HEAD") {
    return false
  }
  const urlPath = (r.originalUrl || r.url || "")
    .split("?")[0]
    .replace(/\/+$/, "")
  const baseAndPath = `${r.baseUrl || ""}${
    r.path === "/" ? "" : r.path || ""
  }`.replace(/\/+$/, "")
  return (
    r.params?.id === "me" ||
    urlPath === "/admin/users/me" ||
    baseAndPath === "/admin/users/me"
  )
}

/**
 * Builds the standardized 403 RBAC_FORBIDDEN JSON payload.
 */
export function buildForbiddenPayload(
  requiredPermission: PermissionKey,
  role: InterdispoRole
) {
  return {
    type: "not_allowed",
    code: "RBAC_FORBIDDEN",
    message:
      "Akses ditolak: akun Anda tidak memiliki izin untuk aksi atau modul ini.",
    required_permission: requiredPermission,
    role,
  }
}

/**
 * Creates an Express/Medusa middleware that enforces any of the specified RBAC permissions.
 */
export function createPermissionMiddleware(
  requiredPermissions: PermissionKey[],
  lookup: AccessLookup = getUserEffectiveAccess,
  options?: PermissionMiddlewareOptions
) {
  return async function rbacGuard(
    req: MedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) {
    if (options?.exemptUsersMe && isAdminUsersMeRead(req)) {
      next()
      return
    }

    if (
      options?.methods &&
      !options.methods.includes(req.method.toUpperCase())
    ) {
      next()
      return
    }

    const authContext = (req as unknown as { auth_context?: AuthContextLike })
      .auth_context
    const actorId = authContext?.actor_id

    if (!actorId) {
      res.status(401).json({
        type: "unauthorized",
        code: "UNAUTHORIZED",
        message: "Autentikasi admin diperlukan.",
      })
      return
    }

    const record = await lookup(actorId)
    if (!record) {
      res.status(403).json(buildForbiddenPayload(requiredPermissions[0], "admin_cs"))
      return
    }

    const hasAccess = requiredPermissions.some(
      (key) => record.access.permissions[key]
    )

    if (!hasAccess) {
      res
        .status(403)
        .json(buildForbiddenPayload(requiredPermissions[0], record.access.role))
      return
    }

    next()
  }
}

/**
 * Middleware enforcing a single required RBAC permission key.
 */
export function requirePermission(
  permission: PermissionKey,
  methods?: string[],
  options?: Omit<PermissionMiddlewareOptions, "methods">
) {
  return createPermissionMiddleware([permission], getUserEffectiveAccess, {
    methods,
    ...options,
  })
}

/**
 * Middleware enforcing that at least one of the given RBAC permission keys is enabled.
 */
export function requireAnyPermission(
  permissions: PermissionKey[],
  methods?: string[],
  options?: Omit<PermissionMiddlewareOptions, "methods">
) {
  return createPermissionMiddleware(permissions, getUserEffectiveAccess, {
    methods,
    ...options,
  })
}

/**
 * Blocks privilege escalation via Medusa's built-in /admin/users endpoints.
 * Changing metadata.interdispo_access / interdispo_account is only permitted via /admin/rbac/users/*.
 */
export function guardUserAccessMutation(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const method = req.method.toUpperCase()
  if (method !== "POST" && method !== "PATCH" && method !== "PUT") {
    next()
    return
  }

  const body = req.body as { metadata?: Record<string, unknown> } | undefined
  if (
    body?.metadata &&
    typeof body.metadata === "object" &&
    (Object.prototype.hasOwnProperty.call(body.metadata, "interdispo_access") ||
      Object.prototype.hasOwnProperty.call(body.metadata, "interdispo_account"))
  ) {
    res.status(403).json({
      type: "not_allowed",
      code: "RBAC_FORBIDDEN",
      message:
        "Perubahan hak akses tidak diizinkan melalui endpoint user umum. Gunakan /admin/rbac/users/:id.",
      required_permission: "module.team_access",
    })
    return
  }

  next()
}

const ORDER_DETAIL_READ_PATTERNS = [
  /^\/admin\/orders\/interdispo\/[^/]+$/,
  /^\/admin\/orders\/(?!interdispo$)[^/]+$/,
]

/** True for a read of ONE order (GET /admin/orders/:id or /admin/orders/interdispo/:id), never the list. */
export function isSingleOrderDetailRead(req: MedusaRequest): boolean {
  const r = req as unknown as { method?: string; originalUrl?: string; url?: string }
  const method = (r.method || "").toUpperCase()
  if (method !== "GET" && method !== "HEAD") return false
  const urlPath = (r.originalUrl || r.url || "").split("?")[0].replace(/\/+$/, "")
  return ORDER_DETAIL_READ_PATTERNS.some((re) => re.test(urlPath))
}

const ordersModuleGuard = requirePermission("module.orders")
const orderDetailReadGuard = requireAnyPermission(["module.orders", "module.shipping"])

/**
 * /admin/orders* guard: the order list and every mutation need module.orders, while reading a single
 * order is also allowed for module.shipping so warehouse staff can open it from the shipping queue
 * to pick and pack items.
 */
export function requireOrderAccess(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const guard = isSingleOrderDetailRead(req) ? orderDetailReadGuard : ordersModuleGuard
  return guard(req, res, next)
}

/**
 * Store settings (/admin/stores* writes) are reserved for Super Admin. GET stays open because the
 * Medusa Admin shell loads the store on boot for every signed-in staff member.
 */
export async function requireSuperAdminForStoreWrites(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const method = req.method.toUpperCase()
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    next()
    return
  }
  const actorId = (req as unknown as { auth_context?: AuthContextLike }).auth_context?.actor_id
  const record = actorId ? await getUserEffectiveAccess(actorId) : null
  if (!record?.access.isSuperAdmin) {
    res
      .status(403)
      .json(buildForbiddenPayload("action.manage_store_config", record?.access.role ?? "admin_cs"))
    return
  }
  next()
}

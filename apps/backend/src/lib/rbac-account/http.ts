import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { verifyEmailpassPassword } from "../account/auth-identity-service"
import { getPgPool } from "../db"
import { getUserEffectiveAccess, RbacStoreError } from "../rbac-store"
import { readAdminAccountState } from "./account-state"
import { findUserByEmail, findUserPasswordIdentity } from "./repository"
import type { StaffActor } from "./staff-account-service"

interface AuthContextLike {
  actor_id?: string
  actor_type?: string
}

function getAuthContext(req: MedusaRequest): AuthContextLike | undefined {
  return (req as unknown as { auth_context?: AuthContextLike }).auth_context
}

export function getRequestIp(req: MedusaRequest): string | null {
  const forwardedFor = req.headers["x-forwarded-for"]
  if (typeof forwardedFor === "string" && forwardedFor.trim()) {
    return forwardedFor.split(",")[0].trim()
  }
  return req.ip || null
}

/** Public origin of the Admin (for activation links): ADMIN_PUBLIC_URL, else the request's own origin. */
export function resolveAdminOrigin(req: MedusaRequest): string {
  const configured = process.env.ADMIN_PUBLIC_URL?.trim()
  if (configured) return configured.replace(/\/+$/, "")
  const forwardedProto = req.headers["x-forwarded-proto"]
  const proto =
    (typeof forwardedProto === "string" && forwardedProto.split(",")[0].trim()) ||
    req.protocol ||
    "https"
  const forwardedHost = req.headers["x-forwarded-host"]
  const host =
    (typeof forwardedHost === "string" && forwardedHost.split(",")[0].trim()) ||
    req.headers.host ||
    "localhost:9000"
  return `${proto}://${host}`
}

/** Resolves the signed-in admin as a StaffActor, or responds 401 and returns null. */
export async function resolveStaffActor(
  req: MedusaRequest,
  res: MedusaResponse
): Promise<StaffActor | null> {
  const actorId = getAuthContext(req)?.actor_id
  const record = actorId ? await getUserEffectiveAccess(actorId) : null
  if (!record) {
    res.status(401).json({
      type: "unauthorized",
      code: "UNAUTHORIZED",
      message: "Sesi admin tidak valid.",
    })
    return null
  }
  return {
    userId: record.user.id,
    email: record.user.email,
    isSuperAdmin: record.access.isSuperAdmin,
    ipAddress: getRequestIp(req),
  }
}

/** Maps domain errors to JSON responses; unexpected errors become a 500 with a safe fallback message. */
export function sendAccountError(res: MedusaResponse, error: unknown, fallback: string): void {
  if (error instanceof RbacStoreError) {
    res.status(error.status).json({
      type: error.status === 403 ? "not_allowed" : error.status === 409 ? "duplicate_error" : "invalid_data",
      code: error.code,
      message: error.message,
    })
    return
  }
  console.error("[rbac-account]", error instanceof Error ? error.message : error)
  res.status(500).json({ type: "unexpected_state", code: "ACCOUNT_OPERATION_FAILED", message: fallback })
}

/**
 * Rejects every /admin request from a staff account that is not active (disabled or pending activation),
 * so deactivation takes effect on running sessions within the RBAC cache TTL (invalidated on change).
 */
export async function adminAccountStatusGate(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
): Promise<void> {
  const auth = getAuthContext(req)
  if (!auth?.actor_id || (auth.actor_type && auth.actor_type !== "user")) {
    next()
    return
  }
  const record = await getUserEffectiveAccess(auth.actor_id)
  const status = record?.user ? readAdminAccountState(record.user.metadata).status : "active"
  if (status !== "active") {
    res.status(401).json({
      type: "unauthorized",
      code: status === "disabled" ? "ACCOUNT_DISABLED" : "ACCOUNT_PENDING_ACTIVATION",
      message:
        status === "disabled"
          ? "Akun Anda telah dinonaktifkan oleh Super Admin."
          : "Akun Anda belum diaktivasi. Buka tautan aktivasi dari email Anda.",
    })
    return
  }
  next()
}

/**
 * Blocks POST /auth/user/emailpass for accounts that are disabled or pending activation.
 * The status is only revealed when the submitted password is correct (no account enumeration).
 */
export async function adminLoginStatusGate(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
): Promise<void> {
  const body = req.body as { email?: unknown; password?: unknown } | undefined
  if (req.method.toUpperCase() !== "POST" || typeof body?.email !== "string" || typeof body.password !== "string") {
    next()
    return
  }
  try {
    const pool = getPgPool()
    const user = await findUserByEmail(pool, body.email)
    const state = user ? readAdminAccountState(user.metadata) : null
    if (!user || !state || state.status === "active") {
      next()
      return
    }
    const identity = await findUserPasswordIdentity(pool, user.id)
    if (!identity || !(await verifyEmailpassPassword(identity.password_hash, body.password))) {
      next()
      return
    }
    res.status(403).json({
      type: "not_allowed",
      code: state.status === "disabled" ? "ACCOUNT_DISABLED" : "ACCOUNT_PENDING_ACTIVATION",
      message:
        state.status === "disabled"
          ? "Akun Anda dinonaktifkan. Hubungi Super Admin untuk mengaktifkan kembali."
          : "Akun belum diaktivasi. Buka tautan aktivasi di email Anda, masukkan kata sandi sementara, lalu buat kata sandi baru.",
    })
  } catch (err) {
    console.warn("[rbac-account] login gate error:", err instanceof Error ? err.message : err)
    next()
  }
}

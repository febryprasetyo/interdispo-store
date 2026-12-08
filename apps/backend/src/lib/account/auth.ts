import crypto from "crypto"
import type { MedusaRequest } from "@medusajs/framework/http"
import { getPgPool } from "../db"
import { AccountError } from "./types"

interface JwtPayloadLike {
  actor_id?: string
  actor_type?: string
  exp?: number
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/")
  const padLen = (4 - (normalized.length % 4)) % 4
  return Buffer.from(normalized + "=".repeat(padLen), "base64")
}

function getJwtSecret(): string {
  return process.env.JWT_SECRET || "supersecret-jwt-key-dev-only"
}

/**
 * Verifies a Medusa HS256 JWT and returns the payload when valid and unexpired.
 */
export function verifyMedusaJwt(token: string, secret = getJwtSecret()): JwtPayloadLike | null {
  const parts = token.split(".")
  if (parts.length !== 3) return null

  const [headerB64, payloadB64, sigB64] = parts
  try {
    const header = JSON.parse(base64UrlDecode(headerB64).toString("utf8")) as { alg?: string }
    if (header.alg !== "HS256") return null

    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(`${headerB64}.${payloadB64}`)
      .digest()
    const actualSig = base64UrlDecode(sigB64)
    if (expectedSig.length !== actualSig.length) return null
    if (!crypto.timingSafeEqual(expectedSig, actualSig)) return null

    const payload = JSON.parse(base64UrlDecode(payloadB64).toString("utf8")) as JwtPayloadLike
    if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
      return null
    }
    return payload
  } catch {
    return null
  }
}

/**
 * Extracts and verifies the authenticated customer ID from `req.auth_context` or `Authorization: Bearer`.
 * Returns `null` if no valid customer session is present.
 */
export function resolveAuthenticatedCustomerId(req: MedusaRequest): string | null {
  const authCtx = (req as unknown as { auth_context?: { actor_id?: string; actor_type?: string } })
    .auth_context
  if (authCtx?.actor_type === "customer" && typeof authCtx.actor_id === "string" && authCtx.actor_id) {
    return authCtx.actor_id
  }

  const rawAuth = req.headers?.authorization
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    return null
  }

  const token = authHeader.slice(7).trim()
  if (!token) return null

  const payload = verifyMedusaJwt(token)
  if (
    payload &&
    payload.actor_type === "customer" &&
    typeof payload.actor_id === "string" &&
    payload.actor_id.length > 0
  ) {
    return payload.actor_id
  }
  return null
}

/**
 * Requires an authenticated customer on the request, throwing `AccountError(401)` otherwise.
 */
export function requireCustomerAuth(req: MedusaRequest): string {
  const customerId = resolveAuthenticatedCustomerId(req)
  if (!customerId) {
    throw new AccountError(401, "UNAUTHORIZED", "Autentikasi pelanggan diperlukan.")
  }
  return customerId
}

/**
 * Requires an authenticated AND active (non-suspended) customer on the request.
 * Rejects suspended accounts with `AccountError(403, "ACCOUNT_SUSPENDED", ...)`.
 */
export async function requireActiveCustomerAuth(req: MedusaRequest): Promise<string> {
  const customerId = requireCustomerAuth(req)
  const pool = getPgPool()
  const res = await pool.query<{ id: string; metadata: Record<string, unknown> | null }>(
    `SELECT id, metadata
     FROM customer
     WHERE id = $1 AND deleted_at IS NULL
     LIMIT 1`,
    [customerId]
  )

  const row = res.rows[0]
  if (!row) {
    throw new AccountError(401, "UNAUTHORIZED", "Sesi pelanggan tidak valid atau akun tidak ditemukan.")
  }

  if (row.metadata?.account_status === "suspended") {
    throw new AccountError(
      403,
      "ACCOUNT_SUSPENDED",
      "Akun Anda sedang ditangguhkan oleh administrator. Silakan hubungi layanan pelanggan Interdispo."
    )
  }

  return customerId
}

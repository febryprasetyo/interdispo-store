import crypto from "crypto"
import type { CustomerProfilePayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { kdf as scryptKdf, verify as scryptVerify } from "scrypt-kdf"
import { getPgPool } from "../db"
import { ensureEarnForOrder } from "../loyalty"
import { safeError } from "../safe-error"
import { normalizeIndonesianPhone } from "../notifications"
import { resolveStorefrontOrigin, sendCustomerPasswordResetEmail } from "./customer-notifications"
import { getCustomerProfile } from "./profile-service"
import { AccountError } from "./types"

const SCRYPT_PARAMS = { logN: 15, r: 8, p: 1 } as const
const JWT_TTL_SECONDS = 60 * 60 * 24 * 7
const RESET_TOKEN_TTL_MINUTES = 30
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Queryable {
  query: <T = Record<string, unknown>>(text: string, values?: unknown[]) => Promise<{ rows: T[] }>
}

interface AuthIdentityCustomerRow {
  customer_id: string
  email: string | null
  metadata: Record<string, unknown> | null
  auth_identity_id: string
  provider_identity_id: string
  provider_metadata: Record<string, unknown> | null
}

const AUTH_IDENTITY_BASE_SQL = `
  SELECT c.id AS customer_id,
         c.email,
         c.metadata,
         ai.id AS auth_identity_id,
         pi.id AS provider_identity_id,
         pi.provider_metadata
  FROM customer c
  JOIN auth_identity ai
    ON ai.app_metadata->>'customer_id' = c.id
   AND ai.deleted_at IS NULL
  JOIN provider_identity pi
    ON pi.auth_identity_id = ai.id
   AND pi.provider = 'emailpass'
   AND pi.deleted_at IS NULL
  WHERE c.has_account = TRUE
    AND c.deleted_at IS NULL`

async function queryAuthIdentityRows(
  db: Queryable,
  whereClause: string,
  params: unknown[],
  limit = 1
): Promise<AuthIdentityCustomerRow[]> {
  const res = await db.query<AuthIdentityCustomerRow>(
    `${AUTH_IDENTITY_BASE_SQL} AND ${whereClause} ORDER BY c.created_at DESC LIMIT ${limit}`,
    params
  )
  return res.rows
}

function validatePasswordStrength(password: string): void {
  if (typeof password !== "string" || password.length < 6) {
    throw new AccountError(400, "WEAK_PASSWORD", "Kata sandi minimal 6 karakter.")
  }
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex")
}

export async function hashEmailpassPassword(password: string): Promise<string> {
  validatePasswordStrength(password)
  const derived = await scryptKdf(password, SCRYPT_PARAMS)
  return derived.toString("base64")
}

export async function verifyEmailpassPassword(storedHash: unknown, password: string): Promise<boolean> {
  if (typeof storedHash !== "string" || storedHash.length === 0) return false
  try {
    return await scryptVerify(Buffer.from(storedHash, "base64"), password)
  } catch {
    return false
  }
}

function signCustomerMedusaJwt(customerId: string, authIdentityId: string): string {
  const iat = Math.floor(Date.now() / 1000)
  const secret = process.env.JWT_SECRET || "supersecret-jwt-key-dev-only"
  const headerB64 = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")
  const payloadB64 = Buffer.from(
    JSON.stringify({
      actor_id: customerId,
      actor_type: "customer",
      auth_identity_id: authIdentityId,
      app_metadata: { customer_id: customerId },
      iat,
      exp: iat + JWT_TTL_SECONDS,
    })
  ).toString("base64url")

  const sig = crypto.createHmac("sha256", secret).update(`${headerB64}.${payloadB64}`).digest("base64url")
  return `${headerB64}.${payloadB64}.${sig}`
}

function buildIndonesianPhoneDigitCandidates(rawPhone: string): string[] | null {
  try {
    const normalized = normalizeIndonesianPhone(rawPhone)
    const withoutCountry = normalized.slice(2)
    return [normalized, `0${withoutCountry}`, withoutCountry]
  } catch {
    return null
  }
}

/**
 * Authenticates a registered customer using either email or Indonesian WhatsApp number.
 */
export async function authenticateCustomerByIdentity(params: {
  identity: string
  password: string
}): Promise<{ token: string; profile: CustomerProfilePayload }> {
  const identity = typeof params.identity === "string" ? params.identity.trim() : ""
  const password = typeof params.password === "string" ? params.password : ""
  if (!identity || !password) {
    throw new AccountError(
      400,
      "INVALID_LOGIN_INPUT",
      "Email atau nomor WhatsApp dan kata sandi wajib diisi."
    )
  }

  const pool = getPgPool()
  let candidateRows: AuthIdentityCustomerRow[] = []

  if (identity.includes("@")) {
    candidateRows = await queryAuthIdentityRows(pool, "LOWER(c.email) = $1", [identity.toLowerCase()], 1)
  } else {
    const phoneDigits = buildIndonesianPhoneDigitCandidates(identity)
    if (!phoneDigits) {
      throw new AccountError(401, "INVALID_CREDENTIALS", "Email, nomor WhatsApp, atau kata sandi tidak sesuai.")
    }
    candidateRows = await queryAuthIdentityRows(
      pool,
      "regexp_replace(COALESCE(c.phone, ''), '\\D', '', 'g') = ANY($1::text[])",
      [phoneDigits],
      5
    )
  }

  let matchedRow: AuthIdentityCustomerRow | null = null
  for (const row of candidateRows) {
    if (await verifyEmailpassPassword(row.provider_metadata?.password, password)) {
      matchedRow = row
      break
    }
  }

  if (!matchedRow) {
    throw new AccountError(401, "INVALID_CREDENTIALS", "Email, nomor WhatsApp, atau kata sandi tidak sesuai.")
  }

  if (matchedRow.metadata?.account_status === "suspended") {
    throw new AccountError(
      403,
      "ACCOUNT_SUSPENDED",
      "Akun Anda sedang ditangguhkan oleh administrator. Silakan hubungi layanan pelanggan Interdispo."
    )
  }

  const token = signCustomerMedusaJwt(matchedRow.customer_id, matchedRow.auth_identity_id)
  const profile = await getCustomerProfile(matchedRow.customer_id)
  return { token, profile }
}

/**
 * Atomically claims guest checkout orders, order addresses, and return claims
 * matching the newly registered customer's email, then soft-deletes old guest rows.
 */
export async function claimGuestOrdersForCustomer(
  customerId: string,
  emailInput?: string
): Promise<{ claimedOrdersCount: number }> {
  const pool = getPgPool()
  const client = await pool.connect()

  try {
    await client.query("BEGIN")

    const targetRes = await client.query<{ id: string; email: string | null; metadata: Record<string, unknown> | null }>(
      `SELECT id, email, metadata FROM customer WHERE id = $1 AND has_account = TRUE AND deleted_at IS NULL LIMIT 1`,
      [customerId]
    )
    const target = targetRes.rows[0]
    if (!target) {
      throw new AccountError(404, "CUSTOMER_NOT_FOUND", "Akun pelanggan tidak ditemukan.")
    }

    const email = (emailInput ?? target.email ?? "").trim().toLowerCase()
    if (!email) {
      await client.query("COMMIT")
      return { claimedOrdersCount: 0 }
    }

    const guestsRes = await client.query<{ id: string }>(
      `SELECT id FROM customer
       WHERE LOWER(email) = LOWER($1) AND has_account = FALSE AND id <> $2 AND deleted_at IS NULL
       FOR UPDATE`,
      [email, customerId]
    )
    const guestIds = guestsRes.rows.map((r) => r.id)
    if (guestIds.length === 0) {
      await client.query("COMMIT")
      return { claimedOrdersCount: 0 }
    }

    const movedOrdersRes = await client.query<{ id: string }>(
      `UPDATE "order" SET customer_id = $1, updated_at = NOW()
       WHERE customer_id = ANY($2::text[]) AND deleted_at IS NULL RETURNING id`,
      [customerId, guestIds]
    )
    await client.query(
      `UPDATE order_address SET customer_id = $1, updated_at = NOW()
       WHERE customer_id = ANY($2::text[]) AND deleted_at IS NULL`,
      [customerId, guestIds]
    )
    await client.query(
      `UPDATE interdispo_return_claims SET customer_id = $1, updated_at = NOW()
       WHERE customer_id = ANY($2::text[])`,
      [customerId, guestIds]
    )
    await client.query(
      `UPDATE customer
       SET deleted_at = NOW(), updated_at = NOW(),
           metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('merged_into_customer_id', $1::text, 'merged_at', NOW()::text)
       WHERE id = ANY($2::text[])`,
      [customerId, guestIds]
    )

    const existingClaimed = Array.isArray(target.metadata?.claimed_guest_customer_ids)
      ? (target.metadata.claimed_guest_customer_ids as string[])
      : []
    const mergedClaimedIds = Array.from(new Set([...existingClaimed, ...guestIds]))

    await client.query(
      `UPDATE customer
       SET metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('claimed_guest_customer_ids', $2::jsonb),
           updated_at = NOW()
       WHERE id = $1`,
      [customerId, JSON.stringify(mergedClaimedIds)]
    )

    await client.query("COMMIT")

    // Poin Dispo: claimed paid orders now belong to a registered customer and can earn points.
    for (const order of movedOrdersRes.rows) {
      await ensureEarnForOrder(order.id).catch((err) => {
        console.error("[account] Failed to record points for claimed order:", safeError(err))
      })
    }
    return { claimedOrdersCount: movedOrdersRes.rowCount ?? movedOrdersRes.rows.length }
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined)
    throw err
  } finally {
    client.release()
  }
}

/**
 * Verifies the customer's current password and updates the scrypt-kdf hash in `provider_identity`.
 */
export async function changeCustomerPassword(params: {
  customerId: string
  currentPassword: string
  newPassword: string
}): Promise<void> {
  if (!params.currentPassword || typeof params.currentPassword !== "string") {
    throw new AccountError(400, "INVALID_CURRENT_PASSWORD", "Kata sandi saat ini wajib diisi.")
  }
  validatePasswordStrength(params.newPassword)

  const pool = getPgPool()
  const rows = await queryAuthIdentityRows(pool, "c.id = $1", [params.customerId], 1)
  const row = rows[0]
  if (!row) {
    throw new AccountError(404, "CUSTOMER_NOT_FOUND", "Akun pelanggan tidak ditemukan.")
  }
  if (row.metadata?.account_status === "suspended") {
    throw new AccountError(403, "ACCOUNT_SUSPENDED", "Akun Anda sedang ditangguhkan oleh administrator.")
  }

  const currentValid = await verifyEmailpassPassword(row.provider_metadata?.password, params.currentPassword)
  if (!currentValid) {
    throw new AccountError(400, "INVALID_CURRENT_PASSWORD", "Kata sandi saat ini tidak sesuai.")
  }

  const nextHash = await hashEmailpassPassword(params.newPassword)
  await pool.query(
    `UPDATE provider_identity
     SET provider_metadata = COALESCE(provider_metadata, '{}'::jsonb) || jsonb_build_object('password', $2::text),
         updated_at = NOW()
     WHERE id = $1`,
    [row.provider_identity_id, nextHash]
  )
}

/**
 * Issues a single-use 30-minute password reset token and emails the reset link.
 * Enforces anti-enumeration for customer requests and explicit errors for admin triggers.
 */
export async function requestPasswordReset(params: {
  email: string
  requestedBy?: "customer" | "admin"
  storefrontOrigin?: string
}): Promise<{ sent: boolean; email: string }> {
  const email = typeof params.email === "string" ? params.email.trim().toLowerCase() : ""
  const requestedBy = params.requestedBy === "admin" ? "admin" : "customer"
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new AccountError(400, "INVALID_EMAIL", "Format alamat email tidak valid.")
  }

  const pool = getPgPool()
  const custRes = await pool.query<{
    id: string
    email: string | null
    first_name: string | null
    last_name: string | null
    has_account: boolean
    metadata: Record<string, unknown> | null
  }>(
    `SELECT id, email, first_name, last_name, has_account, metadata
     FROM customer WHERE LOWER(email) = $1 AND deleted_at IS NULL
     ORDER BY has_account DESC, created_at DESC LIMIT 1`,
    [email]
  )

  const customer = custRes.rows[0]
  if (!customer) {
    if (requestedBy === "admin") {
      throw new AccountError(404, "CUSTOMER_NOT_FOUND", "Pelanggan tidak ditemukan.")
    }
    return { sent: true, email }
  }
  if (!customer.has_account) {
    if (requestedBy === "admin") {
      throw new AccountError(400, "GUEST_NO_ACCOUNT", "Pelanggan guest belum memiliki akun terdaftar.")
    }
    return { sent: true, email }
  }
  if (requestedBy === "customer" && customer.metadata?.account_status === "suspended") {
    return { sent: true, email }
  }

  const rawToken = crypto.randomBytes(32).toString("hex")
  const tokenHash = hashResetToken(rawToken)
  const tokenId = `pwdrst_${crypto.randomUUID().replace(/-/g, "")}`
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000)

  await pool.query(
    `UPDATE interdispo_password_reset_tokens SET used_at = NOW() WHERE customer_id = $1 AND used_at IS NULL`,
    [customer.id]
  )
  await pool.query(
    `INSERT INTO interdispo_password_reset_tokens (id, customer_id, token_hash, requested_by, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [tokenId, customer.id, tokenHash, requestedBy, expiresAt]
  )

  const origin = resolveStorefrontOrigin(params.storefrontOrigin)
  const resetUrl = `${origin}/reset-sandi?token=${encodeURIComponent(rawToken)}`
  const customerName = [customer.first_name, customer.last_name].filter(Boolean).join(" ").trim()

  try {
    await sendCustomerPasswordResetEmail({
      email: customer.email ?? email,
      customerName: customerName || null,
      resetUrl,
      expiresMinutes: RESET_TOKEN_TTL_MINUTES,
    })
  } catch (err) {
    if (requestedBy === "admin") {
      throw new AccountError(
        502,
        "EMAIL_SEND_FAILED",
        `Gagal mengirim email reset kata sandi: ${err instanceof Error ? err.message : String(err)}`
      )
    }
    console.warn("[auth-identity/requestPasswordReset] Failed:", (err as Error).message)
  }

  return { sent: true, email: customer.email ?? email }
}

/**
 * Validates a single-use reset token with row locking (`FOR UPDATE`), updates the customer's
 * password hash in `provider_identity`, and marks the token as consumed.
 */
export async function confirmPasswordReset(params: {
  token: string
  newPassword: string
}): Promise<void> {
  const rawToken = typeof params.token === "string" ? params.token.trim() : ""
  if (!rawToken) {
    throw new AccountError(400, "INVALID_OR_EXPIRED_TOKEN", "Token reset kata sandi tidak valid atau telah kedaluwarsa.")
  }
  validatePasswordStrength(params.newPassword)

  const tokenHash = hashResetToken(rawToken)
  const pool = getPgPool()
  const client = await pool.connect()

  try {
    await client.query("BEGIN")

    const tokenRes = await client.query<{
      id: string
      customer_id: string
      expires_at: Date | string
      used_at: Date | string | null
    }>(
      `SELECT id, customer_id, expires_at, used_at
       FROM interdispo_password_reset_tokens
       WHERE token_hash = $1
       FOR UPDATE`,
      [tokenHash]
    )

    const tokenRow = tokenRes.rows[0]
    if (!tokenRow || tokenRow.used_at !== null || new Date(tokenRow.expires_at).getTime() <= Date.now()) {
      throw new AccountError(400, "INVALID_OR_EXPIRED_TOKEN", "Token reset kata sandi tidak valid atau telah kedaluwarsa.")
    }

    const identityRows = await queryAuthIdentityRows(client, "c.id = $1", [tokenRow.customer_id], 1)
    const identityRow = identityRows[0]
    if (!identityRow) {
      throw new AccountError(400, "INVALID_OR_EXPIRED_TOKEN", "Akun pelanggan untuk token reset ini tidak ditemukan.")
    }
    if (identityRow.metadata?.account_status === "suspended") {
      throw new AccountError(403, "ACCOUNT_SUSPENDED", "Akun Anda sedang ditangguhkan oleh administrator.")
    }

    const nextHash = await hashEmailpassPassword(params.newPassword)
    await client.query(
      `UPDATE provider_identity
       SET provider_metadata = COALESCE(provider_metadata, '{}'::jsonb) || jsonb_build_object('password', $2::text),
           updated_at = NOW()
       WHERE id = $1`,
      [identityRow.provider_identity_id, nextHash]
    )
    await client.query(`UPDATE interdispo_password_reset_tokens SET used_at = NOW() WHERE id = $1`, [tokenRow.id])
    await client.query("COMMIT")
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined)
    throw err
  } finally {
    client.release()
  }
}

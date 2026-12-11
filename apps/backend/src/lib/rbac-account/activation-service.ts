import type {
  AdminActivationTokenInfo,
  UserAccessMetadata,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { hashEmailpassPassword, verifyEmailpassPassword } from "../account/auth-identity-service"
import { getPgPool } from "../db"
import {
  invalidateUserAccessCache,
  RbacStoreError,
  resolveUserRowAccess,
  type RawAdminUserRow,
} from "../rbac-store"
import {
  getStaffPasswordPolicyError,
  readAdminAccountState,
  withAccountState,
} from "./account-state"
import {
  findAccountToken,
  findUserById,
  findUserPasswordIdentity,
  insertAccountAuditLog,
  isTokenUsable,
  updatePasswordHash,
  updateUserMetadata,
} from "./repository"

const INVALID_TOKEN_MESSAGE =
  "Tautan aktivasi tidak valid, sudah dipakai, atau kedaluwarsa. Minta Super Admin mengirim ulang tautan."

function invalidToken(): RbacStoreError {
  return new RbacStoreError(400, "INVALID_OR_EXPIRED_TOKEN", INVALID_TOKEN_MESSAGE)
}

function accessOf(row: RawAdminUserRow): UserAccessMetadata {
  const resolved = resolveUserRowAccess(row)
  return { version: 1, role: resolved.role, overrides: resolved.overrides }
}

/** Returns public details for a valid activation token (used to render the activation form). */
export async function inspectActivationToken(rawToken: unknown): Promise<AdminActivationTokenInfo> {
  const token = typeof rawToken === "string" ? rawToken.trim() : ""
  if (!token) throw invalidToken()

  const pool = getPgPool()
  const row = await findAccountToken(pool, token)
  if (!isTokenUsable(row)) throw invalidToken()
  const user = await findUserById(pool, row.user_id)
  if (!user || readAdminAccountState(user.metadata).status !== "pending_activation") {
    throw invalidToken()
  }
  return {
    email: user.email,
    first_name: user.first_name,
    purpose: row.purpose,
    expires_at: new Date(row.expires_at).toISOString(),
  }
}

/**
 * Activates a pending staff account from its single-use emailed link: the staff member sets their own
 * password (no temporary password involved) and the account becomes active. A confirmation email follows.
 */
export async function activateStaffAccount(params: {
  token: unknown
  newPassword: unknown
  ipAddress: string | null
}): Promise<{ email: string; firstName: string | null; purpose: string }> {
  const token = typeof params.token === "string" ? params.token.trim() : ""
  if (!token) throw invalidToken()

  const pool = getPgPool()
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    const tokenRow = await findAccountToken(client, token, true)
    if (!isTokenUsable(tokenRow)) throw invalidToken()

    const user = await findUserById(client, tokenRow.user_id, true)
    const state = user ? readAdminAccountState(user.metadata) : null
    if (!user || !state || state.status !== "pending_activation") throw invalidToken()

    const policyError = getStaffPasswordPolicyError(params.newPassword, user.email)
    if (policyError) {
      throw new RbacStoreError(400, "WEAK_PASSWORD", policyError)
    }
    const newPassword = params.newPassword as string

    const identity = await findUserPasswordIdentity(client, user.id)
    if (!identity) throw invalidToken()

    await updatePasswordHash(client, identity.provider_identity_id, await hashEmailpassPassword(newPassword))
    const nowIso = new Date().toISOString()
    await updateUserMetadata(
      client,
      user.id,
      withAccountState(user.metadata, {
        ...state,
        status: "active",
        activated_at: state.activated_at ?? nowIso,
        password_changed_at: nowIso,
      })
    )
    await client.query(`UPDATE interdispo_admin_account_tokens SET used_at = NOW() WHERE id = $1`, [tokenRow.id])
    await insertAccountAuditLog(client, {
      eventType: "account_activated",
      actorUserId: user.id,
      actorEmail: user.email,
      target: user,
      access: accessOf(user),
      reason:
        tokenRow.purpose === "reset"
          ? "Staf membuat kata sandi baru melalui tautan reset."
          : "Staf mengaktifkan akun dan membuat kata sandi baru.",
      ipAddress: params.ipAddress,
    })
    await client.query("COMMIT")
    await invalidateUserAccessCache(user.id)
    return { email: user.email, firstName: user.first_name, purpose: tokenRow.purpose }
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined)
    throw err
  } finally {
    client.release()
  }
}

/** Lets a signed-in staff member change their own password after verifying the current one. */
export async function changeOwnPassword(params: {
  userId: string
  currentPassword: unknown
  newPassword: unknown
  ipAddress: string | null
}): Promise<void> {
  const currentPassword = typeof params.currentPassword === "string" ? params.currentPassword : ""
  if (!currentPassword) {
    throw new RbacStoreError(400, "CURRENT_PASSWORD_REQUIRED", "Kata sandi saat ini wajib diisi.")
  }

  const pool = getPgPool()
  const user = await findUserById(pool, params.userId)
  if (!user) {
    throw new RbacStoreError(404, "USER_NOT_FOUND", "Akun tidak ditemukan.")
  }
  const policyError = getStaffPasswordPolicyError(params.newPassword, user.email)
  if (policyError) {
    throw new RbacStoreError(400, "WEAK_PASSWORD", policyError)
  }
  const newPassword = params.newPassword as string
  if (newPassword === currentPassword) {
    throw new RbacStoreError(400, "WEAK_PASSWORD", "Kata sandi baru harus berbeda dari kata sandi saat ini.")
  }

  const identity = await findUserPasswordIdentity(pool, user.id)
  if (!identity || !(await verifyEmailpassPassword(identity.password_hash, currentPassword))) {
    throw new RbacStoreError(400, "INVALID_CURRENT_PASSWORD", "Kata sandi saat ini tidak sesuai.")
  }

  await updatePasswordHash(pool, identity.provider_identity_id, await hashEmailpassPassword(newPassword))
  const state = readAdminAccountState(user.metadata)
  await updateUserMetadata(
    pool,
    user.id,
    withAccountState(user.metadata, { ...state, password_changed_at: new Date().toISOString() })
  )
  await insertAccountAuditLog(pool, {
    eventType: "password_changed",
    actorUserId: user.id,
    actorEmail: user.email,
    target: user,
    access: accessOf(user),
    reason: "Staf mengganti kata sandi akunnya sendiri.",
    ipAddress: params.ipAddress,
  })
  await invalidateUserAccessCache(user.id)
}

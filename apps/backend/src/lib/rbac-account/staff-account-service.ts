import type { IAuthModuleService, IUserModuleService } from "@medusajs/framework/types"
import type {
  AdminAccountState,
  AdminCredentialIssueResponse,
  RbacUserRecord,
  UserAccessMetadata,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { hashEmailpassPassword } from "../account/auth-identity-service"
import { getPgPool } from "../db"
import { getRoleLabel, isValidRole, normalizeOverrides } from "../rbac"
import { ensureRoleRegistry } from "../rbac-role-loader"
import {
  countActiveSuperAdmins,
  invalidateUserAccessCache,
  RbacStoreError,
  resolveUserRowAccess,
  toRbacUserRecord,
  type RawAdminUserRow,
} from "../rbac-store"
import {
  ACCOUNT_METADATA_KEY,
  ACTIVATION_TOKEN_TTL_HOURS,
  generateTemporaryPassword,
  readAdminAccountState,
  RESET_TOKEN_TTL_HOURS,
  withAccountState,
} from "./account-state"
import { sendStaffActivationEmail } from "./email"
import {
  emailpassIdentityExists,
  findUserByEmail,
  findUserById,
  findUserPasswordIdentity,
  insertAccountAuditLog,
  issueAccountToken,
  revokeUserTokens,
  updatePasswordHash,
  updateUserMetadata,
} from "./repository"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface StaffActor {
  userId: string
  email: string
  isSuperAdmin: boolean
  ipAddress: string | null
}

export function requireSuperAdmin(actor: StaffActor): void {
  if (!actor.isSuperAdmin) {
    throw new RbacStoreError(
      403,
      "SUPER_ADMIN_REQUIRED",
      "Hanya Super Admin yang dapat mengelola akun staf."
    )
  }
}

export function normalizeName(value: unknown, field: string, required: boolean): string | null {
  const trimmed = typeof value === "string" ? value.trim() : ""
  if (!trimmed) {
    if (required) {
      throw new RbacStoreError(400, "INVALID_NAME", `${field} wajib diisi.`)
    }
    return null
  }
  if (trimmed.length > 80) {
    throw new RbacStoreError(400, "INVALID_NAME", `${field} maksimal 80 karakter.`)
  }
  return trimmed
}

export function readReason(value: unknown): string {
  const reason = typeof value === "string" ? value.trim() : ""
  if (reason.length < 5) {
    throw new RbacStoreError(
      400,
      "INVALID_REASON",
      "Alasan wajib diisi minimal 5 karakter untuk audit log."
    )
  }
  return reason.slice(0, 500)
}

export function currentAccessMetadata(row: RawAdminUserRow): UserAccessMetadata {
  const resolved = resolveUserRowAccess(row)
  return { version: 1, role: resolved.role, overrides: resolved.overrides }
}

export function buildActivationUrl(adminOrigin: string, rawToken: string): string {
  return `${adminOrigin.replace(/\/+$/, "")}/app/login?aktivasi=${encodeURIComponent(rawToken)}`
}

async function deliverActivationEmail(params: {
  user: RawAdminUserRow
  activationUrl: string
  purpose: "activation" | "reset"
  actor: StaffActor
}): Promise<{ sent: boolean; error: string | null }> {
  try {
    await sendStaffActivationEmail({
      email: params.user.email,
      firstName: params.user.first_name,
      roleLabel: getRoleLabel(resolveUserRowAccess(params.user).role),
      activationUrl: params.activationUrl,
      expiresHours:
        params.purpose === "reset" ? RESET_TOKEN_TTL_HOURS : ACTIVATION_TOKEN_TTL_HOURS,
      purpose: params.purpose,
      invitedBy: params.actor.email,
    })
    return { sent: true, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.warn("[rbac-account] Gagal mengirim email aktivasi:", message)
    return { sent: false, error: message.slice(0, 300) }
  }
}

export interface CreateStaffAccountInput {
  actor: StaffActor
  userModule: IUserModuleService
  authModule: IAuthModuleService
  adminOrigin: string
  email: unknown
  firstName: unknown
  lastName: unknown
  role: unknown
}

/**
 * Creates a staff user + emailpass identity with a temporary password, marks it pending activation,
 * issues a 72-hour activation token and emails the activation link.
 */
export async function createStaffAccount(
  input: CreateStaffAccountInput
): Promise<AdminCredentialIssueResponse> {
  requireSuperAdmin(input.actor)

  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : ""
  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    throw new RbacStoreError(400, "INVALID_EMAIL", "Format alamat email tidak valid.")
  }
  const firstName = normalizeName(input.firstName, "Nama depan", true)
  const lastName = normalizeName(input.lastName, "Nama belakang", false)
  await ensureRoleRegistry()
  if (!isValidRole(input.role)) {
    throw new RbacStoreError(400, "INVALID_ROLE", "Pilih peran staf yang valid.")
  }
  const role = input.role

  const pool = getPgPool()
  if (await findUserByEmail(pool, email)) {
    throw new RbacStoreError(409, "EMAIL_ALREADY_STAFF", "Email ini sudah terdaftar sebagai akun staf.")
  }
  if (await emailpassIdentityExists(pool, email)) {
    throw new RbacStoreError(
      409,
      "EMAIL_IDENTITY_EXISTS",
      "Email ini sudah dipakai akun lain (misalnya akun pelanggan). Gunakan email perusahaan yang berbeda."
    )
  }

  const nowIso = new Date().toISOString()
  const temporaryPassword = generateTemporaryPassword()
  const passwordHash = await hashEmailpassPassword(temporaryPassword)
  const access: UserAccessMetadata = {
    version: 1,
    role,
    overrides: normalizeOverrides(role, {}),
    updated_at: nowIso,
    updated_by: input.actor.userId,
  }
  const accountState: AdminAccountState = {
    status: "pending_activation",
    created_at: nowIso,
    created_by: input.actor.userId,
  }

  const created = await input.userModule.createUsers({
    email,
    first_name: firstName,
    last_name: lastName,
    metadata: { interdispo_access: access, [ACCOUNT_METADATA_KEY]: accountState },
  })

  try {
    await input.authModule.createAuthIdentities({
      provider_identities: [
        { provider: "emailpass", entity_id: email, provider_metadata: { password: passwordHash } },
      ],
      app_metadata: { user_id: created.id },
    })
  } catch (err) {
    await input.userModule.deleteUsers([created.id]).catch(() => undefined)
    throw err
  }

  const userRow = await findUserById(pool, created.id)
  if (!userRow) {
    throw new RbacStoreError(500, "USER_CREATE_FAILED", "Akun staf gagal dibuat.")
  }

  const { rawToken, expiresAt } = await issueAccountToken(pool, {
    userId: userRow.id,
    purpose: "activation",
    createdBy: input.actor.userId,
    ttlHours: ACTIVATION_TOKEN_TTL_HOURS,
  })
  await insertAccountAuditLog(pool, {
    eventType: "account_created",
    actorUserId: input.actor.userId,
    actorEmail: input.actor.email,
    target: userRow,
    access,
    reason: `Akun staf dibuat dengan peran ${getRoleLabel(role)}.`,
    ipAddress: input.actor.ipAddress,
  })

  const activationUrl = buildActivationUrl(input.adminOrigin, rawToken)
  const delivery = await deliverActivationEmail({
    user: userRow,
    activationUrl,
    purpose: "activation",
    actor: input.actor,
  })

  return {
    user: toRbacUserRecord(userRow),
    temporary_password: temporaryPassword,
    activation_url: activationUrl,
    activation_expires_at: expiresAt.toISOString(),
    email_sent: delivery.sent,
    email_error: delivery.error,
  }
}

/**
 * Issues a new temporary password and a 24-hour reset link. The account returns to pending activation
 * until the staff member sets a new password through the link.
 */
export async function resetStaffPassword(input: {
  actor: StaffActor
  adminOrigin: string
  targetUserId: string
}): Promise<AdminCredentialIssueResponse> {
  requireSuperAdmin(input.actor)
  if (input.actor.userId === input.targetUserId) {
    throw new RbacStoreError(
      400,
      "SELF_RESET_NOT_ALLOWED",
      "Gunakan menu Profil > Ubah Kata Sandi untuk mengganti kata sandi akun Anda sendiri."
    )
  }

  const pool = getPgPool()
  const target = await findUserById(pool, input.targetUserId)
  if (!target) {
    throw new RbacStoreError(404, "USER_NOT_FOUND", "Akun staf tidak ditemukan.")
  }
  const state = readAdminAccountState(target.metadata)
  if (state.status === "disabled") {
    throw new RbacStoreError(
      400,
      "ACCOUNT_DISABLED",
      "Aktifkan kembali akun ini sebelum mereset kata sandinya."
    )
  }
  const identity = await findUserPasswordIdentity(pool, target.id)
  if (!identity) {
    throw new RbacStoreError(
      409,
      "PASSWORD_IDENTITY_MISSING",
      "Akun ini tidak memiliki identitas login email & kata sandi."
    )
  }

  const temporaryPassword = generateTemporaryPassword()
  await updatePasswordHash(pool, identity.provider_identity_id, await hashEmailpassPassword(temporaryPassword))
  const updated = await updateUserMetadata(
    pool,
    target.id,
    withAccountState(target.metadata, { ...state, status: "pending_activation" })
  )
  await invalidateUserAccessCache(target.id)

  const { rawToken, expiresAt } = await issueAccountToken(pool, {
    userId: target.id,
    purpose: "reset",
    createdBy: input.actor.userId,
    ttlHours: RESET_TOKEN_TTL_HOURS,
  })
  await insertAccountAuditLog(pool, {
    eventType: "password_reset",
    actorUserId: input.actor.userId,
    actorEmail: input.actor.email,
    target,
    access: currentAccessMetadata(target),
    reason: "Kata sandi direset oleh Super Admin; staf wajib membuat kata sandi baru.",
    ipAddress: input.actor.ipAddress,
  })

  const activationUrl = buildActivationUrl(input.adminOrigin, rawToken)
  const delivery = await deliverActivationEmail({
    user: updated,
    activationUrl,
    purpose: "reset",
    actor: input.actor,
  })

  return {
    user: toRbacUserRecord(updated),
    temporary_password: temporaryPassword,
    activation_url: activationUrl,
    activation_expires_at: expiresAt.toISOString(),
    email_sent: delivery.sent,
    email_error: delivery.error,
  }
}

/**
 * Enables or disables a staff account. Disabled accounts cannot sign in and their running sessions
 * are rejected by the admin account status gate on the next request.
 */
export async function setStaffAccountStatus(input: {
  actor: StaffActor
  targetUserId: string
  active: unknown
  reason: unknown
}): Promise<RbacUserRecord> {
  requireSuperAdmin(input.actor)
  if (typeof input.active !== "boolean") {
    throw new RbacStoreError(400, "INVALID_STATUS", "Nilai status akun tidak valid.")
  }
  const reason = readReason(input.reason)
  if (!input.active && input.actor.userId === input.targetUserId) {
    throw new RbacStoreError(400, "SELF_LOCKOUT_PROTECTED", "Anda tidak dapat menonaktifkan akun Anda sendiri.")
  }

  const pool = getPgPool()
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    const { rows: allUsers } = await client.query<RawAdminUserRow>(
      `SELECT id, email, first_name, last_name, metadata, created_at, updated_at
       FROM "user" WHERE deleted_at IS NULL FOR UPDATE`
    )
    const target = allUsers.find((row) => row.id === input.targetUserId)
    if (!target) {
      throw new RbacStoreError(404, "USER_NOT_FOUND", "Akun staf tidak ditemukan.")
    }
    const state = readAdminAccountState(target.metadata)
    const nowIso = new Date().toISOString()
    let nextState: AdminAccountState

    if (!input.active) {
      if (state.status === "disabled") {
        throw new RbacStoreError(400, "ALREADY_DISABLED", "Akun ini sudah nonaktif.")
      }
      if (
        state.status === "active" &&
        resolveUserRowAccess(target).isSuperAdmin &&
        countActiveSuperAdmins(allUsers) <= 1
      ) {
        throw new RbacStoreError(
          400,
          "LAST_SUPER_ADMIN_PROTECTED",
          "Super Admin aktif terakhir tidak dapat dinonaktifkan."
        )
      }
      nextState = {
        ...state,
        status: "disabled",
        status_before_disable: state.status,
        disabled_at: nowIso,
        disabled_by: input.actor.userId,
        disabled_reason: reason,
      }
    } else {
      if (state.status !== "disabled") {
        throw new RbacStoreError(400, "ALREADY_ENABLED", "Akun ini tidak sedang nonaktif.")
      }
      nextState = {
        ...state,
        status: state.status_before_disable ?? "active",
        status_before_disable: null,
        disabled_at: null,
        disabled_by: null,
        disabled_reason: null,
      }
    }

    const updated = await updateUserMetadata(client, target.id, withAccountState(target.metadata, nextState))
    if (!input.active) {
      await revokeUserTokens(client, target.id)
    }
    await insertAccountAuditLog(client, {
      eventType: input.active ? "account_enabled" : "account_disabled",
      actorUserId: input.actor.userId,
      actorEmail: input.actor.email,
      target,
      access: currentAccessMetadata(target),
      reason,
      ipAddress: input.actor.ipAddress,
    })
    await client.query("COMMIT")
    await invalidateUserAccessCache(target.id)
    return toRbacUserRecord(updated)
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined)
    throw err
  } finally {
    client.release()
  }
}

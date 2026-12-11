import type { IAuthModuleService, IUserModuleService } from "@medusajs/framework/types"
import type { RbacUserRecord } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import {
  countActiveSuperAdmins,
  invalidateUserAccessCache,
  RbacStoreError,
  resolveUserRowAccess,
  toRbacUserRecord,
  type RawAdminUserRow,
} from "../rbac-store"
import { isAccountActive } from "./account-state"
import { insertAccountAuditLog, revokeUserTokens } from "./repository"
import {
  currentAccessMetadata,
  normalizeName,
  readReason,
  requireSuperAdmin,
  type StaffActor,
} from "./staff-account-service"

const USER_COLUMNS = "id, email, first_name, last_name, metadata, created_at, updated_at"

/**
 * Super Admin only: updates a staff member's display name (audited). Role and permission
 * changes keep going through PUT /admin/rbac/users/:id.
 */
export async function updateStaffProfile(input: {
  actor: StaffActor
  targetUserId: string
  firstName: unknown
  lastName: unknown
}): Promise<RbacUserRecord> {
  requireSuperAdmin(input.actor)
  const firstName = normalizeName(input.firstName, "Nama depan", true)
  const lastName = normalizeName(input.lastName, "Nama belakang", false)

  const pool = getPgPool()
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    const { rows } = await client.query<RawAdminUserRow>(
      `SELECT ${USER_COLUMNS} FROM "user" WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`,
      [input.targetUserId]
    )
    const target = rows[0]
    if (!target) {
      throw new RbacStoreError(404, "USER_NOT_FOUND", "Akun staf tidak ditemukan.")
    }
    if (target.first_name === firstName && (target.last_name ?? null) === lastName) {
      await client.query("ROLLBACK")
      return toRbacUserRecord(target)
    }
    const { rows: updatedRows } = await client.query<RawAdminUserRow>(
      `UPDATE "user" SET first_name = $2, last_name = $3, updated_at = NOW()
       WHERE id = $1 RETURNING ${USER_COLUMNS}`,
      [target.id, firstName, lastName]
    )
    const previousName = [target.first_name, target.last_name].filter(Boolean).join(" ") || "-"
    const nextName = [firstName, lastName].filter(Boolean).join(" ")
    await insertAccountAuditLog(client, {
      eventType: "profile_updated",
      actorUserId: input.actor.userId,
      actorEmail: input.actor.email,
      target,
      access: currentAccessMetadata(target),
      reason: `Nama diubah: ${previousName} -> ${nextName}`,
      ipAddress: input.actor.ipAddress,
    })
    await client.query("COMMIT")
    return toRbacUserRecord(updatedRows[0])
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined)
    throw err
  } finally {
    client.release()
  }
}

/**
 * Super Admin only: deletes a staff account. The user row is removed, its pending tokens are revoked
 * and its emailpass login identity is removed so the email can be registered again later.
 * Protected: no self-delete and the last active Super Admin cannot be deleted. Audit history is kept.
 */
export async function deleteStaffAccount(input: {
  actor: StaffActor
  userModule: IUserModuleService
  authModule: IAuthModuleService
  targetUserId: string
  reason: unknown
}): Promise<{ id: string; deleted: true }> {
  requireSuperAdmin(input.actor)
  const reason = readReason(input.reason)
  if (input.actor.userId === input.targetUserId) {
    throw new RbacStoreError(400, "SELF_DELETE_PROTECTED", "Anda tidak dapat menghapus akun Anda sendiri.")
  }

  const pool = getPgPool()
  const { rows: allUsers } = await pool.query<RawAdminUserRow>(
    `SELECT ${USER_COLUMNS} FROM "user" WHERE deleted_at IS NULL`
  )
  const target = allUsers.find((row) => row.id === input.targetUserId)
  if (!target) {
    throw new RbacStoreError(404, "USER_NOT_FOUND", "Akun staf tidak ditemukan.")
  }
  if (
    resolveUserRowAccess(target).isSuperAdmin &&
    isAccountActive(target.metadata) &&
    countActiveSuperAdmins(allUsers) <= 1
  ) {
    throw new RbacStoreError(400, "LAST_SUPER_ADMIN_PROTECTED", "Super Admin aktif terakhir tidak dapat dihapus.")
  }

  const { rows: identities } = await pool.query<{ id: string; app_metadata: Record<string, unknown> | null }>(
    `SELECT ai.id, ai.app_metadata FROM auth_identity ai
     JOIN provider_identity pi ON pi.auth_identity_id = ai.id
     WHERE pi.provider = 'emailpass' AND LOWER(pi.entity_id) = LOWER($1)
       AND ai.deleted_at IS NULL AND pi.deleted_at IS NULL`,
    [target.email]
  )

  await revokeUserTokens(pool, target.id)
  await insertAccountAuditLog(pool, {
    eventType: "account_deleted",
    actorUserId: input.actor.userId,
    actorEmail: input.actor.email,
    target,
    access: currentAccessMetadata(target),
    reason,
    ipAddress: input.actor.ipAddress,
  })
  await input.userModule.deleteUsers([target.id])

  for (const identity of identities) {
    const appMetadata = identity.app_metadata ?? {}
    if (appMetadata.user_id !== target.id) continue
    const otherActors = Object.keys(appMetadata).filter((key) => key !== "user_id" && appMetadata[key])
    if (otherActors.length > 0) {
      // Identity is shared with another actor (e.g. a customer): only unlink the staff user
      const { user_id: _removed, ...rest } = appMetadata
      await pool.query(`UPDATE auth_identity SET app_metadata = $2::jsonb WHERE id = $1`, [
        identity.id,
        JSON.stringify(rest),
      ])
    } else {
      await input.authModule.deleteAuthIdentities([identity.id])
    }
  }

  await invalidateUserAccessCache(target.id)
  return { id: target.id, deleted: true }
}

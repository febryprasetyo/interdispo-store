import crypto from "crypto"
import Redis from "ioredis"
import type {
  EffectiveAccessResult,
  InterdispoRole,
  PermissionKey,
  RbacAuditLogRecord,
  RbacUserRecord,
  UserAccessMetadata,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "./db"
import {
  isValidRole,
  normalizeOverrides,
  resolveEffectiveAccess,
  getRolePresetMap,
} from "./rbac"
import { isAccountActive, readAdminAccountState } from "./rbac-account/account-state"
import { ensureRoleRegistry } from "./rbac-role-loader"

const RBAC_CACHE_TTL_SECONDS = 30
const RBAC_CACHE_KEY_PREFIX = "rbac:user:"

let redisClient: Redis | null = null

function getRedisClient(): Redis | null {
  const url = process.env.REDIS_CACHE_URL || process.env.REDIS_URL
  if (!url) return null
  if (!redisClient) {
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      connectTimeout: 1500,
      commandTimeout: 1500,
      enableReadyCheck: false,
      lazyConnect: true,
    })
    redisClient.on("error", () => {
      // Fall back gracefully to PostgreSQL when Redis cache is unavailable
    })
  }
  return redisClient
}

/**
 * Domain error thrown by RBAC store validation and persistence helpers.
 */
export class RbacStoreError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "RbacStoreError"
    this.status = status
    this.code = code
  }
}

export interface RawAdminUserRow {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  metadata: Record<string, unknown> | null
  created_at?: string | null
  updated_at: string | null
}

function getBootstrapAllowlist(): Set<string> {
  const raw = process.env.RBAC_BOOTSTRAP_SUPER_ADMINS || ""
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  )
}

function extractRawAccess(
  row: RawAdminUserRow
): Partial<UserAccessMetadata> | null {
  const meta = row.metadata?.interdispo_access
  if (!meta || typeof meta !== "object") {
    return null
  }
  return meta as Partial<UserAccessMetadata>
}

export function resolveUserRowAccess(row: RawAdminUserRow): EffectiveAccessResult {
  const rawAccess = extractRawAccess(row)
  if (rawAccess && isValidRole(rawAccess.role)) {
    return resolveEffectiveAccess(rawAccess)
  }

  if (getBootstrapAllowlist().has(row.email.trim().toLowerCase())) {
    return resolveEffectiveAccess({
      version: 1,
      role: "super_admin",
      overrides: {},
    })
  }

  return resolveEffectiveAccess({
    version: 1,
    role: "admin_cs",
    overrides: {},
  })
}

/** Maps a raw admin user row to the API record shape (resolved access + account lifecycle). */
export function toRbacUserRecord(row: RawAdminUserRow): RbacUserRecord {
  return {
    id: row.id,
    email: row.email,
    first_name: row.first_name,
    last_name: row.last_name,
    access: resolveUserRowAccess(row),
    account: readAdminAccountState(row.metadata),
    created_at: row.created_at ?? null,
    updated_at: row.updated_at,
  }
}

/** Counts super admins whose account is active (pending/disabled accounts cannot sign in). */
export function countActiveSuperAdmins(rows: RawAdminUserRow[]): number {
  return rows.filter(
    (row) => isAccountActive(row.metadata) && resolveUserRowAccess(row).isSuperAdmin
  ).length
}

/** Drops every cached effective-access entry (after a role preset change affects many users). */
export async function invalidateAllUserAccessCache(): Promise<void> {
  const redis = getRedisClient()
  if (!redis) return
  try {
    const keys = await redis.keys(`${RBAC_CACHE_KEY_PREFIX}*`)
    if (keys.length > 0) await redis.del(...keys)
  } catch {
    // Ignore transient Redis error; entries expire within the cache TTL
  }
}

/**
 * Invalidates the cached effective RBAC entry for the specified admin user.
 */
export async function invalidateUserAccessCache(userId: string): Promise<void> {
  const redis = getRedisClient()
  if (!redis) return
  try {
    await redis.del(`${RBAC_CACHE_KEY_PREFIX}${userId}`)
  } catch {
    // Ignore transient Redis error
  }
}

/**
 * Resolves an admin user and their effective permissions, using Redis cache with PostgreSQL fallback.
 */
export async function getUserEffectiveAccess(userId: string): Promise<{
  user: RawAdminUserRow
  access: EffectiveAccessResult
} | null> {
  await ensureRoleRegistry()
  const redis = getRedisClient()
  const cacheKey = `${RBAC_CACHE_KEY_PREFIX}${userId}`

  if (redis) {
    try {
      const cached = await redis.get(cacheKey)
      if (cached) {
        return JSON.parse(cached) as {
          user: RawAdminUserRow
          access: EffectiveAccessResult
        }
      }
    } catch {
      // Ignore cache read error and read from DB
    }
  }

  const db = getPgPool()
  const { rows } = await db.query<RawAdminUserRow>(
    `
    SELECT id, email, first_name, last_name, metadata, created_at, updated_at
    FROM "user"
    WHERE id = $1 AND deleted_at IS NULL
    LIMIT 1
    `,
    [userId]
  )

  if (rows.length === 0) {
    return null
  }

  const user = rows[0]
  const payload = {
    user,
    access: resolveUserRowAccess(user),
  }

  if (redis) {
    try {
      await redis.set(
        cacheKey,
        JSON.stringify(payload),
        "EX",
        RBAC_CACHE_TTL_SECONDS
      )
    } catch {
      // Ignore cache write error
    }
  }

  return payload
}

/**
 * Lists all active admin users along with their resolved permissions and active super admin count.
 */
export async function listRbacUsers(): Promise<{
  users: RbacUserRecord[]
  super_admin_count: number
  presets: ReturnType<typeof getRolePresetMap>
}> {
  await ensureRoleRegistry()
  const db = getPgPool()
  const { rows } = await db.query<RawAdminUserRow>(
    `
    SELECT id, email, first_name, last_name, metadata, created_at, updated_at
    FROM "user"
    WHERE deleted_at IS NULL
    ORDER BY created_at ASC
    `
  )

  const users: RbacUserRecord[] = rows.map(toRbacUserRecord)
  const superAdminCount = countActiveSuperAdmins(rows)

  return {
    users,
    super_admin_count: superAdminCount,
    presets: getRolePresetMap(),
  }
}

export interface ValidateNextAccessParams {
  actorUserId: string
  actorIsSuperAdmin: boolean
  targetUserId: string
  targetCurrentRole: InterdispoRole
  superAdminCount: number
  nextRole: unknown
  nextOverrides: Partial<Record<PermissionKey, unknown>> | undefined
  reason: unknown
}

/**
 * Validates role transition, anti-lockout invariants, and audit reason, returning normalized access metadata.
 */
export function validateAndBuildNextAccess(
  params: ValidateNextAccessParams
): { nextAccess: UserAccessMetadata; resolved: EffectiveAccessResult } {
  const trimmedReason =
    typeof params.reason === "string" ? params.reason.trim() : ""
  if (trimmedReason.length < 5) {
    throw new RbacStoreError(
      400,
      "INVALID_REASON",
      "Alasan perubahan hak akses wajib diisi minimal 5 karakter untuk audit log."
    )
  }

  if (!isValidRole(params.nextRole)) {
    throw new RbacStoreError(
      400,
      "INVALID_ROLE",
      "Role tidak valid atau sudah dihapus. Pilih role yang tersedia."
    )
  }

  if (
    !params.actorIsSuperAdmin &&
    (params.targetCurrentRole === "super_admin" ||
      params.nextRole === "super_admin")
  ) {
    throw new RbacStoreError(
      403,
      "SUPER_ADMIN_REQUIRED",
      "Hanya Super Admin yang dapat mengelola atau menetapkan role Super Admin."
    )
  }

  if (
    params.targetCurrentRole === "super_admin" &&
    params.nextRole !== "super_admin" &&
    params.superAdminCount <= 1
  ) {
    throw new RbacStoreError(
      400,
      "LAST_SUPER_ADMIN_PROTECTED",
      "Super Admin terakhir tidak dapat diturunkan karena sistem memerlukan minimal 1 Super Admin aktif."
    )
  }

  const normalizedOverrides = normalizeOverrides(
    params.nextRole,
    params.nextOverrides
  )
  const nextAccess: UserAccessMetadata = {
    version: 1,
    role: params.nextRole,
    overrides: normalizedOverrides,
    updated_at: new Date().toISOString(),
    updated_by: params.actorUserId,
  }
  const resolved = resolveEffectiveAccess(nextAccess)

  if (
    params.actorUserId === params.targetUserId &&
    !resolved.permissions["module.team_access"]
  ) {
    throw new RbacStoreError(
      400,
      "SELF_LOCKOUT_PROTECTED",
      "Anda tidak dapat menonaktifkan akses Tim & Hak Akses milik akun sendiri."
    )
  }

  return { nextAccess, resolved }
}

export interface UpdateUserRbacInput {
  actorUserId: string
  actorEmail: string
  actorIsSuperAdmin: boolean
  targetUserId: string
  role: unknown
  overrides: Partial<Record<PermissionKey, unknown>> | undefined
  reason: unknown
  ipAddress: string | null
}

/**
 * Atomically updates a target admin user's RBAC metadata, inserts an audit log row, and invalidates Redis cache.
 */
export async function updateUserRbacAccess(
  input: UpdateUserRbacInput
): Promise<{ user: RbacUserRecord; audit_log_id: string }> {
  await ensureRoleRegistry()
  const db = getPgPool()
  const client = await db.connect()

  try {
    await client.query("BEGIN")

    const { rows: allUsers } = await client.query<RawAdminUserRow>(
      `
      SELECT id, email, first_name, last_name, metadata, created_at, updated_at
      FROM "user"
      WHERE deleted_at IS NULL
      FOR UPDATE
      `
    )

    const targetRow = allUsers.find((u) => u.id === input.targetUserId)
    if (!targetRow) {
      throw new RbacStoreError(
        404,
        "USER_NOT_FOUND",
        "Akun staf yang dipilih tidak ditemukan."
      )
    }

    const superAdminCount = countActiveSuperAdmins(allUsers)
    const previousResolved = resolveUserRowAccess(targetRow)
    const previousRaw = extractRawAccess(targetRow)
    const previousAccess: UserAccessMetadata | null =
      previousRaw && isValidRole(previousRaw.role)
        ? {
            version: 1,
            role: previousRaw.role,
            overrides: normalizeOverrides(previousRaw.role, previousRaw.overrides),
            updated_at: previousRaw.updated_at,
            updated_by: previousRaw.updated_by,
          }
        : null

    const { nextAccess } = validateAndBuildNextAccess({
      actorUserId: input.actorUserId,
      actorIsSuperAdmin: input.actorIsSuperAdmin,
      targetUserId: input.targetUserId,
      targetCurrentRole: previousResolved.role,
      superAdminCount,
      nextRole: input.role,
      nextOverrides: input.overrides,
      reason: input.reason,
    })

    const nextMetadata = {
      ...(targetRow.metadata ?? {}),
      interdispo_access: nextAccess,
    }

    const { rows: updatedRows } = await client.query<RawAdminUserRow>(
      `
      UPDATE "user"
      SET metadata = $1::jsonb, updated_at = NOW()
      WHERE id = $2
      RETURNING id, email, first_name, last_name, metadata, created_at, updated_at
      `,
      [JSON.stringify(nextMetadata), targetRow.id]
    )

    const auditLogId = `rbac_log_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`
    const trimmedReason = String(input.reason).trim()

    await client.query(
      `
      INSERT INTO interdispo_rbac_audit_log (
        id, actor_user_id, actor_email, target_user_id, target_email,
        previous_access, next_access, reason, ip_address
      ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9)
      `,
      [
        auditLogId,
        input.actorUserId,
        input.actorEmail,
        targetRow.id,
        targetRow.email,
        previousAccess ? JSON.stringify(previousAccess) : null,
        JSON.stringify(nextAccess),
        trimmedReason,
        input.ipAddress,
      ]
    )

    await client.query("COMMIT")
    await invalidateUserAccessCache(targetRow.id)

    const updated = updatedRows[0]
    return {
      user: toRbacUserRecord(updated),
      audit_log_id: auditLogId,
    }
  } catch (error) {
    await client.query("ROLLBACK")
    throw error
  } finally {
    client.release()
  }
}

/**
 * Lists paginated RBAC change audit logs, optionally filtered by target user ID.
 */
export async function listRbacAuditLogs(opts: {
  targetUserId?: string
  limit?: number
  offset?: number
}): Promise<{ logs: RbacAuditLogRecord[]; count: number }> {
  const db = getPgPool()
  const limit = Math.min(Math.max(Number(opts.limit || 50), 1), 100)
  const offset = Math.max(Number(opts.offset || 0), 0)

  const params: unknown[] = []
  let whereSql = ""
  if (opts.targetUserId) {
    params.push(opts.targetUserId)
    whereSql = `WHERE target_user_id = $${params.length}`
  }

  const countResult = await db.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM interdispo_rbac_audit_log ${whereSql}`,
    params
  )

  params.push(limit, offset)
  const { rows } = await db.query<RbacAuditLogRecord>(
    `
    SELECT id, actor_user_id, actor_email, target_user_id, target_email,
           previous_access, next_access, reason, ip_address, event_type, created_at
    FROM interdispo_rbac_audit_log
    ${whereSql}
    ORDER BY created_at DESC
    LIMIT $${params.length - 1} OFFSET $${params.length}
    `,
    params
  )

  return {
    logs: rows,
    count: Number(countResult.rows[0]?.count ?? 0),
  }
}

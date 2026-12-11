import type {
  PermissionKey,
  RbacRoleRecord,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "./db"
import {
  ALL_PERMISSION_KEYS,
  getRoleDefinition,
  listRoleDefinitions,
  normalizePermissionSet,
  type RoleDefinition,
} from "./rbac"
import type { StaffActor } from "./rbac-account/staff-account-service"
import { readReason, requireSuperAdmin } from "./rbac-account/staff-account-service"
import { ensureRoleRegistry } from "./rbac-role-loader"
import {
  invalidateAllUserAccessCache,
  RbacStoreError,
  resolveUserRowAccess,
  type RawAdminUserRow,
} from "./rbac-store"

const ROLE_KEY_REGEX = /^[a-z][a-z0-9_]{1,39}$/
const SUPER_ADMIN_KEY = "super_admin"

async function countUsersPerRole(): Promise<Map<string, number>> {
  const { rows } = await getPgPool().query<RawAdminUserRow>(
    `SELECT id, email, first_name, last_name, metadata, created_at, updated_at
     FROM "user" WHERE deleted_at IS NULL`
  )
  const counts = new Map<string, number>()
  for (const row of rows) {
    const role = resolveUserRowAccess(row).role
    counts.set(role, (counts.get(role) ?? 0) + 1)
  }
  return counts
}

function toRecord(def: RoleDefinition, counts: Map<string, number>): RbacRoleRecord {
  const isSuperAdmin = def.key === SUPER_ADMIN_KEY
  const permissions = isSuperAdmin
    ? (Object.fromEntries(ALL_PERMISSION_KEYS.map((key) => [key, true])) as Record<PermissionKey, boolean>)
    : def.permissions
  return {
    key: def.key,
    name: def.name,
    description: def.description,
    is_system: def.isSystem,
    is_super_admin: isSuperAdmin,
    permissions,
    user_count: counts.get(def.key) ?? 0,
    updated_at: def.updatedAt,
  }
}

/** All roles (system first, then custom) with permission presets and assigned user counts. */
export async function listRoles(): Promise<RbacRoleRecord[]> {
  await ensureRoleRegistry(true)
  const counts = await countUsersPerRole()
  return listRoleDefinitions().map((def) => toRecord(def, counts))
}

function readRoleName(value: unknown): string {
  const name = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : ""
  if (name.length < 3 || name.length > 60) {
    throw new RbacStoreError(400, "INVALID_ROLE_NAME", "Nama role wajib diisi 3-60 karakter.")
  }
  return name
}

function readDescription(value: unknown): string | null {
  const text = typeof value === "string" ? value.trim() : ""
  return text ? text.slice(0, 200) : null
}

/** Builds a role key slug from the display name, e.g. "Staf Keuangan" -> "staf_keuangan". */
export function slugifyRoleKey(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^(\d)/, "r_$1")
    .slice(0, 40)
}

function readPermissions(value: unknown): Record<PermissionKey, boolean> {
  if (!value || typeof value !== "object") {
    throw new RbacStoreError(400, "INVALID_PERMISSIONS", "Daftar hak akses role tidak valid.")
  }
  const permissions = normalizePermissionSet(value as Partial<Record<PermissionKey, unknown>>)
  if (!Object.entries(permissions).some(([key, on]) => key.startsWith("module.") && on)) {
    throw new RbacStoreError(400, "EMPTY_ROLE", "Aktifkan minimal satu menu untuk role ini.")
  }
  return permissions
}

async function writeRoleAudit(params: {
  actor: StaffActor
  eventType: "role_created" | "role_updated" | "role_deleted"
  key: string
  name: string
  previous: Record<PermissionKey, boolean> | null
  next: Record<PermissionKey, boolean> | null
  reason: string
}): Promise<void> {
  const id = `rbac_log_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`
  await getPgPool().query(
    `INSERT INTO interdispo_rbac_audit_log (
       id, actor_user_id, actor_email, target_user_id, target_email,
       previous_access, next_access, reason, ip_address, event_type
     ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, $10)`,
    [
      id,
      params.actor.userId,
      params.actor.email,
      `role:${params.key}`,
      `Role: ${params.name}`,
      params.previous ? JSON.stringify({ role: params.key, permissions: params.previous }) : null,
      JSON.stringify({ role: params.key, permissions: params.next ?? {} }),
      params.reason,
      params.actor.ipAddress,
      params.eventType,
    ]
  )
}

async function afterRoleChange(): Promise<void> {
  await ensureRoleRegistry(true)
  await invalidateAllUserAccessCache()
}

export async function createRole(input: {
  actor: StaffActor
  name: unknown
  description: unknown
  permissions: unknown
  reason: unknown
}): Promise<RbacRoleRecord> {
  requireSuperAdmin(input.actor)
  const name = readRoleName(input.name)
  const description = readDescription(input.description)
  const permissions = readPermissions(input.permissions)
  const reason = readReason(input.reason)
  await ensureRoleRegistry(true)

  const key = slugifyRoleKey(name)
  if (!ROLE_KEY_REGEX.test(key)) {
    throw new RbacStoreError(400, "INVALID_ROLE_NAME", "Nama role harus memuat huruf atau angka.")
  }
  const duplicateName = listRoleDefinitions().some((def) => def.name.toLowerCase() === name.toLowerCase())
  if (getRoleDefinition(key) || duplicateName) {
    throw new RbacStoreError(409, "ROLE_EXISTS", "Role dengan nama ini sudah ada.")
  }

  await getPgPool().query(
    `INSERT INTO interdispo_rbac_roles (key, name, description, is_system, permissions, updated_by)
     VALUES ($1, $2, $3, FALSE, $4::jsonb, $5)`,
    [key, name, description, JSON.stringify(permissions), input.actor.userId]
  )
  await writeRoleAudit({ actor: input.actor, eventType: "role_created", key, name, previous: null, next: permissions, reason })
  await afterRoleChange()
  const created = (await listRoles()).find((role) => role.key === key)
  if (!created) throw new RbacStoreError(500, "ROLE_CREATE_FAILED", "Role gagal dibuat.")
  return created
}

export async function updateRole(input: {
  actor: StaffActor
  key: string
  name: unknown
  description: unknown
  permissions: unknown
  reason: unknown
}): Promise<RbacRoleRecord> {
  requireSuperAdmin(input.actor)
  await ensureRoleRegistry(true)
  const existing = getRoleDefinition(input.key)
  if (!existing) throw new RbacStoreError(404, "ROLE_NOT_FOUND", "Role tidak ditemukan.")
  if (existing.key === SUPER_ADMIN_KEY) {
    throw new RbacStoreError(400, "SUPER_ADMIN_LOCKED", "Hak akses Super Admin selalu penuh dan tidak dapat diubah.")
  }
  const name = existing.isSystem ? existing.name : readRoleName(input.name)
  const description = readDescription(input.description) ?? existing.description
  const permissions = readPermissions(input.permissions)
  const reason = readReason(input.reason)
  if (!existing.isSystem) {
    const clash = listRoleDefinitions().some(
      (def) => def.key !== existing.key && def.name.toLowerCase() === name.toLowerCase()
    )
    if (clash) throw new RbacStoreError(409, "ROLE_EXISTS", "Role dengan nama ini sudah ada.")
  }

  await getPgPool().query(
    `INSERT INTO interdispo_rbac_roles (key, name, description, is_system, permissions, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, NOW())
     ON CONFLICT (key) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
       permissions = EXCLUDED.permissions, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
    [existing.key, name, description, existing.isSystem, JSON.stringify(permissions), input.actor.userId]
  )
  await writeRoleAudit({
    actor: input.actor,
    eventType: "role_updated",
    key: existing.key,
    name,
    previous: existing.permissions,
    next: permissions,
    reason,
  })
  await afterRoleChange()
  const updated = (await listRoles()).find((role) => role.key === existing.key)
  if (!updated) throw new RbacStoreError(500, "ROLE_UPDATE_FAILED", "Role gagal disimpan.")
  return updated
}

export async function deleteRole(input: { actor: StaffActor; key: string; reason: unknown }): Promise<void> {
  requireSuperAdmin(input.actor)
  const reason = readReason(input.reason)
  await ensureRoleRegistry(true)
  const existing = getRoleDefinition(input.key)
  if (!existing) throw new RbacStoreError(404, "ROLE_NOT_FOUND", "Role tidak ditemukan.")
  if (existing.isSystem) {
    throw new RbacStoreError(400, "SYSTEM_ROLE_LOCKED", "Role bawaan sistem tidak dapat dihapus.")
  }
  const assigned = (await countUsersPerRole()).get(existing.key) ?? 0
  if (assigned > 0) {
    throw new RbacStoreError(
      409,
      "ROLE_IN_USE",
      `Role masih dipakai ${assigned} akun. Pindahkan akun tersebut ke role lain sebelum menghapus.`
    )
  }
  await getPgPool().query(`DELETE FROM interdispo_rbac_roles WHERE key = $1`, [existing.key])
  await writeRoleAudit({
    actor: input.actor,
    eventType: "role_deleted",
    key: existing.key,
    name: existing.name,
    previous: existing.permissions,
    next: null,
    reason,
  })
  await afterRoleChange()
}

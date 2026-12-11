import crypto from "crypto"
import type {
  RbacAuditEventType,
  UserAccessMetadata,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import type { RawAdminUserRow } from "../rbac-store"
import { generateAccountToken, hashAccountToken } from "./account-state"

export interface Queryable {
  query: <T = Record<string, unknown>>(
    text: string,
    values?: unknown[]
  ) => Promise<{ rows: T[]; rowCount?: number | null }>
}

const USER_COLUMNS = "id, email, first_name, last_name, metadata, created_at, updated_at"

export async function findUserById(
  db: Queryable,
  userId: string,
  forUpdate = false
): Promise<RawAdminUserRow | null> {
  const { rows } = await db.query<RawAdminUserRow>(
    `SELECT ${USER_COLUMNS} FROM "user"
     WHERE id = $1 AND deleted_at IS NULL LIMIT 1 ${forUpdate ? "FOR UPDATE" : ""}`,
    [userId]
  )
  return rows[0] ?? null
}

export async function findUserByEmail(
  db: Queryable,
  email: string
): Promise<RawAdminUserRow | null> {
  const { rows } = await db.query<RawAdminUserRow>(
    `SELECT ${USER_COLUMNS} FROM "user"
     WHERE LOWER(email) = LOWER($1) AND deleted_at IS NULL
     ORDER BY created_at ASC LIMIT 1`,
    [email.trim()]
  )
  return rows[0] ?? null
}

export async function updateUserMetadata(
  db: Queryable,
  userId: string,
  metadata: Record<string, unknown>
): Promise<RawAdminUserRow> {
  const { rows } = await db.query<RawAdminUserRow>(
    `UPDATE "user" SET metadata = $1::jsonb, updated_at = NOW()
     WHERE id = $2 RETURNING ${USER_COLUMNS}`,
    [JSON.stringify(metadata), userId]
  )
  return rows[0]
}

export interface UserPasswordIdentity {
  provider_identity_id: string
  password_hash: string | null
}

/** Finds the emailpass provider identity linked to an admin user via auth_identity.app_metadata.user_id. */
export async function findUserPasswordIdentity(
  db: Queryable,
  userId: string
): Promise<UserPasswordIdentity | null> {
  const { rows } = await db.query<{
    provider_identity_id: string
    provider_metadata: Record<string, unknown> | null
  }>(
    `SELECT pi.id AS provider_identity_id, pi.provider_metadata
     FROM auth_identity ai
     JOIN provider_identity pi
       ON pi.auth_identity_id = ai.id AND pi.provider = 'emailpass' AND pi.deleted_at IS NULL
     WHERE ai.app_metadata->>'user_id' = $1 AND ai.deleted_at IS NULL
     LIMIT 1`,
    [userId]
  )
  const row = rows[0]
  if (!row) return null
  const hash = row.provider_metadata?.password
  return {
    provider_identity_id: row.provider_identity_id,
    password_hash: typeof hash === "string" ? hash : null,
  }
}

export async function emailpassIdentityExists(
  db: Queryable,
  email: string
): Promise<boolean> {
  const { rows } = await db.query<{ id: string }>(
    `SELECT id FROM provider_identity
     WHERE provider = 'emailpass' AND LOWER(entity_id) = LOWER($1) AND deleted_at IS NULL
     LIMIT 1`,
    [email.trim()]
  )
  return rows.length > 0
}

export async function updatePasswordHash(
  db: Queryable,
  providerIdentityId: string,
  passwordHash: string
): Promise<void> {
  await db.query(
    `UPDATE provider_identity
     SET provider_metadata = COALESCE(provider_metadata, '{}'::jsonb) || jsonb_build_object('password', $2::text),
         updated_at = NOW()
     WHERE id = $1`,
    [providerIdentityId, passwordHash]
  )
}

export async function revokeUserTokens(db: Queryable, userId: string): Promise<void> {
  await db.query(
    `UPDATE interdispo_admin_account_tokens SET used_at = NOW()
     WHERE user_id = $1 AND used_at IS NULL`,
    [userId]
  )
}

/** Revokes previous tokens and issues a fresh single-use token. Returns the raw token (never stored). */
export async function issueAccountToken(
  db: Queryable,
  params: {
    userId: string
    purpose: "activation" | "reset"
    createdBy: string | null
    ttlHours: number
  }
): Promise<{ rawToken: string; expiresAt: Date }> {
  await revokeUserTokens(db, params.userId)
  const rawToken = generateAccountToken()
  const expiresAt = new Date(Date.now() + params.ttlHours * 60 * 60 * 1000)
  await db.query(
    `INSERT INTO interdispo_admin_account_tokens
       (id, user_id, token_hash, purpose, created_by, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      `admtok_${crypto.randomUUID().replace(/-/g, "")}`,
      params.userId,
      hashAccountToken(rawToken),
      params.purpose,
      params.createdBy,
      expiresAt,
    ]
  )
  return { rawToken, expiresAt }
}

export interface AccountTokenRow {
  id: string
  user_id: string
  purpose: "activation" | "reset"
  failed_attempts: number
  expires_at: Date | string
  used_at: Date | string | null
}

export async function findAccountToken(
  db: Queryable,
  rawToken: string,
  forUpdate = false
): Promise<AccountTokenRow | null> {
  const { rows } = await db.query<AccountTokenRow>(
    `SELECT id, user_id, purpose, failed_attempts, expires_at, used_at
     FROM interdispo_admin_account_tokens
     WHERE token_hash = $1 ${forUpdate ? "FOR UPDATE" : ""}`,
    [hashAccountToken(rawToken)]
  )
  return rows[0] ?? null
}

export function isTokenUsable(token: AccountTokenRow | null): token is AccountTokenRow {
  return Boolean(
    token &&
      token.used_at === null &&
      new Date(token.expires_at).getTime() > Date.now()
  )
}

export async function insertAccountAuditLog(
  db: Queryable,
  params: {
    eventType: RbacAuditEventType
    actorUserId: string
    actorEmail: string
    target: RawAdminUserRow
    access: UserAccessMetadata
    reason: string
    ipAddress: string | null
  }
): Promise<string> {
  const id = `rbac_log_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`
  await db.query(
    `INSERT INTO interdispo_rbac_audit_log (
       id, actor_user_id, actor_email, target_user_id, target_email,
       previous_access, next_access, reason, ip_address, event_type
     ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $6::jsonb, $7, $8, $9)`,
    [
      id,
      params.actorUserId,
      params.actorEmail,
      params.target.id,
      params.target.email,
      JSON.stringify(params.access),
      params.reason,
      params.ipAddress,
      params.eventType,
    ]
  )
  return id
}

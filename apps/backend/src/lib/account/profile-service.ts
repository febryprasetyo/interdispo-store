import type { CustomerAccountStatus, CustomerProfilePayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { listCustomerAddresses } from "./address-service"
import { AccountError, type ProfileUpdateInput } from "./types"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface CustomerRow {
  id: string
  email: string | null
  first_name: string | null
  last_name: string | null
  phone: string | null
  company_name: string | null
  has_account: boolean
  metadata: Record<string, unknown> | null
  created_at: Date | string
}

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString()
}

function resolveAccountStatus(metadata: Record<string, unknown> | null): CustomerAccountStatus {
  return metadata?.account_status === "suspended" ? "suspended" : "active"
}

function mapCustomerRow(row: CustomerRow): CustomerProfilePayload {
  return {
    id: row.id,
    email: row.email ?? "",
    first_name: row.first_name,
    last_name: row.last_name,
    phone: row.phone,
    company_name: row.company_name,
    has_account: Boolean(row.has_account),
    account_status: resolveAccountStatus(row.metadata),
    created_at: toIso(row.created_at),
  }
}

export async function getCustomerProfile(customerId: string): Promise<CustomerProfilePayload> {
  const pool = getPgPool()
  const [custRes, addresses] = await Promise.all([
    pool.query<CustomerRow>(
      `SELECT id, email, first_name, last_name, phone, company_name, has_account, metadata, created_at
       FROM customer
       WHERE id = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [customerId]
    ),
    listCustomerAddresses(customerId),
  ])

  const row = custRes.rows[0]
  if (!row) {
    throw new AccountError(404, "CUSTOMER_NOT_FOUND", "Profil pelanggan tidak ditemukan.")
  }

  return {
    ...mapCustomerRow(row),
    addresses,
  }
}

export async function updateCustomerProfile(
  customerId: string,
  input: ProfileUpdateInput
): Promise<CustomerProfilePayload> {
  const pool = getPgPool()
  const existingRes = await pool.query<CustomerRow>(
    `SELECT id, email, first_name, last_name, phone, company_name, has_account, metadata, created_at
     FROM customer
     WHERE id = $1 AND deleted_at IS NULL
     LIMIT 1`,
    [customerId]
  )
  const existing = existingRes.rows[0]
  if (!existing) {
    throw new AccountError(404, "CUSTOMER_NOT_FOUND", "Profil pelanggan tidak ditemukan.")
  }

  let nextEmail = existing.email
  if (input.email !== undefined) {
    const trimmedEmail = typeof input.email === "string" ? input.email.trim().toLowerCase() : ""
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      throw new AccountError(400, "INVALID_EMAIL", "Format alamat email tidak valid.")
    }
    nextEmail = trimmedEmail
  }

  const currentEmailNormalized = (existing.email ?? "").trim().toLowerCase()
  const emailChanged =
    typeof nextEmail === "string" &&
    nextEmail.length > 0 &&
    nextEmail !== currentEmailNormalized

  const nextFirstName =
    input.first_name !== undefined ? input.first_name?.trim() || null : existing.first_name
  const nextLastName =
    input.last_name !== undefined ? input.last_name?.trim() || null : existing.last_name
  const nextPhone = input.phone !== undefined ? input.phone?.trim() || null : existing.phone
  const nextCompany =
    input.company_name !== undefined ? input.company_name?.trim() || null : existing.company_name
  const nextMeta =
    input.metadata !== undefined
      ? { ...(existing.metadata ?? {}), ...input.metadata }
      : existing.metadata

  if (!emailChanged) {
    await pool.query(
      `UPDATE customer
       SET email = $2,
           first_name = $3,
           last_name = $4,
           phone = $5,
           company_name = $6,
           metadata = $7::jsonb,
           updated_at = NOW()
       WHERE id = $1 AND deleted_at IS NULL`,
      [
        customerId,
        nextEmail,
        nextFirstName,
        nextLastName,
        nextPhone,
        nextCompany,
        nextMeta ? JSON.stringify(nextMeta) : null,
      ]
    )

    return getCustomerProfile(customerId)
  }

  const client = await pool.connect()
  try {
    await client.query("BEGIN")

    const customerConflict = await client.query<{ id: string }>(
      `SELECT id
       FROM customer
       WHERE LOWER(email) = LOWER($1)
         AND has_account = TRUE
         AND id <> $2
         AND deleted_at IS NULL
       LIMIT 1`,
      [nextEmail, customerId]
    )
    if (customerConflict.rows.length > 0) {
      throw new AccountError(
        409,
        "EMAIL_ALREADY_USED",
        "Email tersebut sudah digunakan oleh akun lain."
      )
    }

    const identityConflict = await client.query<{ id: string }>(
      `SELECT pi.id
       FROM provider_identity pi
       LEFT JOIN auth_identity ai
         ON ai.id = pi.auth_identity_id
        AND ai.deleted_at IS NULL
       WHERE pi.provider = 'emailpass'
         AND LOWER(pi.entity_id) = LOWER($1)
         AND pi.deleted_at IS NULL
         AND COALESCE(ai.app_metadata->>'customer_id', '') <> $2
       LIMIT 1`,
      [nextEmail, customerId]
    )
    if (identityConflict.rows.length > 0) {
      throw new AccountError(
        409,
        "EMAIL_ALREADY_USED",
        "Email tersebut sudah digunakan oleh akun lain."
      )
    }

    await client.query(
      `UPDATE customer
       SET email = $2,
           first_name = $3,
           last_name = $4,
           phone = $5,
           company_name = $6,
           metadata = $7::jsonb,
           updated_at = NOW()
       WHERE id = $1 AND deleted_at IS NULL`,
      [
        customerId,
        nextEmail,
        nextFirstName,
        nextLastName,
        nextPhone,
        nextCompany,
        nextMeta ? JSON.stringify(nextMeta) : null,
      ]
    )

    await client.query(
      `UPDATE provider_identity
       SET entity_id = $2,
           updated_at = NOW()
       WHERE provider = 'emailpass'
         AND deleted_at IS NULL
         AND auth_identity_id IN (
           SELECT id
           FROM auth_identity
           WHERE app_metadata->>'customer_id' = $1
             AND deleted_at IS NULL
         )`,
      [customerId, nextEmail]
    )

    await client.query("COMMIT")
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined)
    if (err instanceof AccountError) {
      throw err
    }
    if ((err as { code?: string })?.code === "23505") {
      throw new AccountError(
        409,
        "EMAIL_ALREADY_USED",
        "Email tersebut sudah digunakan oleh akun lain."
      )
    }
    throw err
  } finally {
    client.release()
  }

  return getCustomerProfile(customerId)
}

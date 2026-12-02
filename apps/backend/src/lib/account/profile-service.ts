import type { CustomerProfilePayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { listCustomerAddresses } from "./address-service"
import { AccountError, type ProfileUpdateInput } from "./types"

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

function mapCustomerRow(row: CustomerRow): CustomerProfilePayload {
  return {
    id: row.id,
    email: row.email ?? "",
    first_name: row.first_name,
    last_name: row.last_name,
    phone: row.phone,
    company_name: row.company_name,
    has_account: Boolean(row.has_account),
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

  const nextEmail =
    typeof input.email === "string" && input.email.trim().length > 0
      ? input.email.trim().toLowerCase()
      : existing.email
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

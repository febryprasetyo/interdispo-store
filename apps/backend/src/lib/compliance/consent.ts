import type { Pool, PoolClient } from "pg"
import { getPgPool } from "../db"

/** CMS pages whose text a buyer / member agrees to (UU PDP: consent must be provable). */
export const PRIVACY_POLICY_SLUG = "kebijakan-privasi"
export const TERMS_SLUG = "syarat-ketentuan"

export interface ConsentRecord {
  privacy_consent_at: string
  privacy_policy_version: string
  terms_version: string
  consent_source: "register" | "checkout"
}

/**
 * Snapshot of what was agreed to: the time, and the `updated_at` of the privacy policy and terms pages,
 * which identifies the exact text shown. "unpublished" when the page does not exist.
 */
export async function buildConsentRecord(
  source: ConsentRecord["consent_source"],
  db: Pick<Pool | PoolClient, "query"> = getPgPool(),
  now: Date = new Date()
): Promise<ConsentRecord> {
  const res = await db.query<{ slug: string; updated_at: Date | string }>(
    `SELECT slug, updated_at FROM interdispo_static_pages WHERE slug = ANY($1::text[])`,
    [[PRIVACY_POLICY_SLUG, TERMS_SLUG]]
  )
  const version = (slug: string) => {
    const row = res.rows.find((r) => r.slug === slug)
    return row ? new Date(row.updated_at).toISOString() : "unpublished"
  }
  return {
    privacy_consent_at: now.toISOString(),
    privacy_policy_version: version(PRIVACY_POLICY_SLUG),
    terms_version: version(TERMS_SLUG),
    consent_source: source,
  }
}

/** Stores the consent on the customer (metadata), keeping other metadata keys. */
export async function recordCustomerConsent(customerId: string, record: ConsentRecord): Promise<void> {
  await getPgPool().query(
    `UPDATE customer SET metadata = COALESCE(metadata, '{}'::jsonb) || $2::jsonb, updated_at = NOW() WHERE id = $1`,
    [customerId, JSON.stringify(record)]
  )
}

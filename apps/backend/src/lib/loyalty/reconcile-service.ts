import { getPgPool } from "../db"

export interface PointsReconcileResult {
  /** Balance rows that differ from the ledger sums (or ledger customers without a balance row). */
  accountMismatches: number
  /** Positive rows whose unspent `remaining` is larger than the row itself. */
  remainingOverflows: number
  /** Up to 5 customer ids, for the alert text. */
  sampleCustomerIds: string[]
}

/**
 * Read-only check that `interdispo_points_account` equals the ledger it is computed from.
 * Every ledger write refreshes the balance in the same transaction, so any difference means a
 * write path skipped the refresh or someone edited a table by hand.
 */
export async function reconcilePointsAccounts(): Promise<PointsReconcileResult> {
  const pool = getPgPool()
  const [accounts, overflow] = await Promise.all([
    pool.query<{ customer_id: string }>(
      `WITH sums AS (
         SELECT customer_id,
                COALESCE(SUM(points) FILTER (WHERE status = 'active'), 0) AS active_balance,
                COALESCE(SUM(points) FILTER (WHERE status = 'pending'), 0) AS pending_balance
         FROM interdispo_points_ledger
         GROUP BY customer_id
       )
       SELECT COALESCE(a.customer_id, s.customer_id) AS customer_id
       FROM sums s
       FULL OUTER JOIN interdispo_points_account a ON a.customer_id = s.customer_id
       WHERE a.customer_id IS NULL
          OR a.active_balance <> COALESCE(s.active_balance, 0)
          OR a.pending_balance <> COALESCE(s.pending_balance, 0)
       ORDER BY 1`
    ),
    pool.query<{ n: string }>(
      `SELECT COUNT(*)::text AS n FROM interdispo_points_ledger
       WHERE points > 0 AND remaining IS NOT NULL AND remaining > points`
    ),
  ])
  return {
    accountMismatches: accounts.rows.length,
    remainingOverflows: Number(overflow.rows[0]?.n ?? 0),
    sampleCustomerIds: accounts.rows.slice(0, 5).map((row) => row.customer_id),
  }
}

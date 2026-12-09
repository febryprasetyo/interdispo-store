import { getPgPool } from "../lib/db"

/**
 * Old vs new Poin Dispo per registered customer, as CSV on stdout. Read-only; run before the
 * production rollout to see who sees a different number:
 *   npx medusa exec ./src/scripts/points-compare-report.ts > points-compare.csv
 *
 * Old number = what the account page used to show: floor(Σ paid order totals incl. shipping / 10.000),
 * never reduced by cancellations or returns. New = ledger balance (active + pending).
 */
export default async function pointsCompareReport(): Promise<void> {
  const res = await getPgPool().query<{
    customer_id: string
    email: string | null
    paid_orders: string
    paid_total: string
    active_balance: number | null
    pending_balance: number | null
  }>(
    `SELECT c.id AS customer_id, c.email,
            COUNT(o.id)::text AS paid_orders,
            COALESCE(SUM(COALESCE(
              NULLIF(o.metadata->>'gross_amount', '')::numeric,
              (SELECT (s.totals->>'total')::numeric FROM order_summary s WHERE s.order_id = o.id AND s.deleted_at IS NULL LIMIT 1),
              0
            )), 0)::text AS paid_total,
            a.active_balance, a.pending_balance
     FROM customer c
     LEFT JOIN "order" o ON o.customer_id = c.id
       AND EXISTS (
         SELECT 1 FROM interdispo_order_meta m
         WHERE m.order_id = o.id AND m.payment_status IN ('settlement', 'capture')
       )
     LEFT JOIN interdispo_points_account a ON a.customer_id = c.id
     WHERE c.has_account = TRUE AND c.deleted_at IS NULL
     GROUP BY c.id, c.email, a.active_balance, a.pending_balance
     ORDER BY c.created_at`
  )

  const csv = (value: string | number) => {
    const text = String(value)
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const lines = ["customer_id,email,paid_orders,paid_total,old_points,new_active,new_pending,new_total,difference"]
  let changed = 0
  for (const row of res.rows) {
    const oldPoints = Math.floor(Number(row.paid_total) / 10000)
    const active = Number(row.active_balance ?? 0)
    const pending = Number(row.pending_balance ?? 0)
    const difference = active + pending - oldPoints
    if (difference !== 0) changed += 1
    lines.push(
      [row.customer_id, row.email ?? "", row.paid_orders, Math.round(Number(row.paid_total)), oldPoints, active, pending, active + pending, difference]
        .map(csv)
        .join(",")
    )
  }
  process.stdout.write(lines.join("\n") + "\n")
  console.error(`[points-compare] ${res.rows.length} member, ${changed} dengan angka berbeda`)
}

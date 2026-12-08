import { Client } from "pg"
import * as dotenv from "dotenv"
import { getPgPool } from "../../src/lib/db"
import { withTransaction } from "../../src/lib/loyalty/ledger-store"
import {
  activateOrderEarn,
  applyRedeemInTx,
  DEFAULT_LOYALTY_SETTINGS,
  applyPaymentRefund,
  applyReturnClaimRefund,
  ensureEarnForOrder,
  getOrderPointsMap,
  getPointsSummary,
  voidPendingOrderEarn,
} from "../../src/lib/loyalty"

dotenv.config()

/**
 * Poin Dispo ledger against a real database (migration 014): earn → activate → clawback,
 * idempotent replays, voiding, and guest orders. Fixture rows use a unique prefix and are removed.
 */
describe("Poin Dispo ledger (migration 014)", () => {
  let client: Client
  const P = `dbtest_pts_${Date.now()}_`

  beforeAll(async () => {
    client = new Client({
      connectionString:
        process.env.DIRECT_DATABASE_URL ||
        process.env.DATABASE_URL ||
        "postgres://interdispo@127.0.0.1:5436/interdispo_sandbox",
    })
    await client.connect()
  })

  afterAll(async () => {
    await client.query(`DELETE FROM interdispo_points_ledger WHERE customer_id LIKE $1`, [`${P}%`])
    await client.query(`DELETE FROM interdispo_points_account WHERE customer_id LIKE $1`, [`${P}%`])
    await client.query(`DELETE FROM interdispo_return_claims WHERE id LIKE $1`, [`${P}%`])
    await client.query(`DELETE FROM interdispo_shipments WHERE id LIKE $1`, [`${P}%`])
    await client.query(`DELETE FROM interdispo_order_meta WHERE order_id LIKE $1`, [`${P}%`])
    await client.query(`DELETE FROM "order" WHERE id LIKE $1`, [`${P}%`])
    await client.query(`DELETE FROM customer WHERE id LIKE $1`, [`${P}%`])
    await client.end()
    await getPgPool().end()
  })

  async function seedOrder(opts: { key: string; hasAccount?: boolean; subtotal?: number; discount?: number }) {
    const customerId = `${P}cus_${opts.key}`
    const orderId = `${P}ord_${opts.key}`
    await client.query(
      `INSERT INTO customer (id, email, has_account) VALUES ($1, $2, $3)`,
      [customerId, `${opts.key}@${P}test.invalid`, opts.hasAccount ?? true]
    )
    await client.query(
      `INSERT INTO "order" (id, customer_id, currency_code, metadata) VALUES ($1, $2, 'idr', $3::jsonb)`,
      [
        orderId,
        customerId,
        JSON.stringify({
          subtotal: opts.subtotal ?? 125000,
          order_discount_amount: opts.discount ?? 5000,
          discount_amount: opts.discount ?? 5000,
          shipping_fee: 20000,
          insurance_fee: 3500,
        }),
      ]
    )
    await client.query(
      `INSERT INTO interdispo_order_meta
         (order_id, display_id, guest_token_hash, customer_contact, payment_status, payment_mode, shipping_mode)
       VALUES ($1, $2, 'x', 'x', 'settlement', 'mock', 'mock')`,
      [orderId, `IDP-${opts.key}`]
    )
    return { customerId, orderId }
  }

  async function ledger(orderId: string) {
    const res = await client.query(
      `SELECT entry_type, status, points, remaining, expires_at FROM interdispo_points_ledger
       WHERE order_id = $1 ORDER BY created_at, entry_type`,
      [orderId]
    )
    return res.rows
  }

  test("paid order earns pending points on the product basis, once", async () => {
    const { customerId, orderId } = await seedOrder({ key: "earn" })

    await expect(ensureEarnForOrder(orderId)).resolves.toEqual({ created: true, points: 12 })
    await expect(ensureEarnForOrder(orderId)).resolves.toEqual({ created: false, points: 0 })

    const rows = await ledger(orderId)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ entry_type: "earn", status: "pending", points: 12 })

    const summary = await getPointsSummary(customerId)
    expect(summary).toMatchObject({ activeBalance: 0, pendingBalance: 12 })
  })

  test("activation makes points spendable with a 12-month expiry; a return refund takes back its share", async () => {
    const { customerId, orderId } = await seedOrder({ key: "activate" })
    await ensureEarnForOrder(orderId)

    await expect(activateOrderEarn(orderId, 12)).resolves.toBe(true)
    await expect(activateOrderEarn(orderId, 12)).resolves.toBe(false)

    const [earn] = await ledger(orderId)
    expect(earn).toMatchObject({ status: "active", points: 12, remaining: 12 })
    const monthsAhead = (new Date(earn.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 30)
    expect(monthsAhead).toBeGreaterThan(11)

    const claimId = `${P}ret_half`
    await client.query(
      `INSERT INTO interdispo_return_claims
         (id, order_id, display_id, customer_id, customer_name, customer_contact, reason, description,
          unboxing_video_url, items, refund_amount, status)
       VALUES ($1, $2, 'IDP-activate', $3, 'x', 'x', 'x', 'x', 'x', '[]'::jsonb, 60000, 'refunded')`,
      [claimId, orderId, customerId]
    )
    await expect(applyReturnClaimRefund(claimId)).resolves.toBe(6)
    await expect(applyReturnClaimRefund(claimId)).resolves.toBe(0)

    const rows = await ledger(orderId)
    expect(rows.find((r) => r.entry_type === "earn")).toMatchObject({ remaining: 6 })
    expect(rows.find((r) => r.entry_type === "clawback")).toMatchObject({ status: "active", points: -6 })
    await expect(getPointsSummary(customerId)).resolves.toMatchObject({ activeBalance: 6, pendingBalance: 0 })

    const map = await getOrderPointsMap([orderId])
    expect(map.get(orderId)).toEqual({ points: 6, status: "active" })
  })

  test("a clawback before activation is netted when the earn activates", async () => {
    const { customerId, orderId } = await seedOrder({ key: "net" })
    await ensureEarnForOrder(orderId)

    const claimId = `${P}ret_quarter`
    await client.query(
      `INSERT INTO interdispo_return_claims
         (id, order_id, display_id, customer_id, customer_name, customer_contact, reason, description,
          unboxing_video_url, items, refund_amount, status)
       VALUES ($1, $2, 'IDP-net', $3, 'x', 'x', 'x', 'x', 'x', '[]'::jsonb, 30000, 'refunded')`,
      [claimId, orderId, customerId]
    )
    await expect(applyReturnClaimRefund(claimId)).resolves.toBe(3)
    await expect(getPointsSummary(customerId)).resolves.toMatchObject({ pendingBalance: 9 })

    await activateOrderEarn(orderId, 12)
    const earn = (await ledger(orderId)).find((r) => r.entry_type === "earn")
    expect(earn).toMatchObject({ status: "active", remaining: 9 })
    await expect(getPointsSummary(customerId)).resolves.toMatchObject({ activeBalance: 9, pendingBalance: 0 })
  })

  test("a pending earn is voided when the order is canceled or the payment refunded", async () => {
    const canceled = await seedOrder({ key: "void" })
    await ensureEarnForOrder(canceled.orderId)
    await expect(voidPendingOrderEarn(canceled.orderId)).resolves.toBe(true)
    expect((await ledger(canceled.orderId))[0]).toMatchObject({ status: "void" })
    await expect(getPointsSummary(canceled.customerId)).resolves.toMatchObject({ pendingBalance: 0 })

    const refunded = await seedOrder({ key: "payrefund" })
    await ensureEarnForOrder(refunded.orderId)
    await activateOrderEarn(refunded.orderId, 12)
    await applyPaymentRefund(refunded.orderId)
    await applyPaymentRefund(refunded.orderId)
    await expect(getPointsSummary(refunded.customerId)).resolves.toMatchObject({ activeBalance: 0 })
  })

  test("guest orders and orders below the per-point amount earn nothing", async () => {
    const guest = await seedOrder({ key: "guest", hasAccount: false })
    await expect(ensureEarnForOrder(guest.orderId)).resolves.toEqual({ created: false, points: 0 })

    const small = await seedOrder({ key: "small", subtotal: 9000, discount: 0 })
    await expect(ensureEarnForOrder(small.orderId)).resolves.toEqual({ created: false, points: 0 })
    expect(await ledger(small.orderId)).toHaveLength(0)
  })

  test("a partial return gives back the same share of the points used; a payment refund the rest", async () => {
    const source = await seedOrder({ key: "spendsrc" })
    await ensureEarnForOrder(source.orderId)
    await activateOrderEarn(source.orderId, 12)
    // Top the member up to 100 active points through the earn on a large order.
    await client.query(
      `UPDATE interdispo_points_ledger SET points = 100, remaining = 100 WHERE order_id = $1 AND entry_type = 'earn'`,
      [source.orderId]
    )

    const spend = await seedOrder({ key: "spend" })
    await client.query(`UPDATE "order" SET customer_id = $1 WHERE id = $2`, [source.customerId, spend.orderId])
    await withTransaction((tx) =>
      applyRedeemInTx(tx, {
        customerId: source.customerId,
        orderId: spend.orderId,
        points: 80,
        productAmount: 50000,
        settings: DEFAULT_LOYALTY_SETTINGS,
      })
    )
    await expect(getPointsSummary(source.customerId)).resolves.toMatchObject({ activeBalance: 20 })

    const claimId = `${P}ret_spend`
    await client.query(
      `INSERT INTO interdispo_return_claims
         (id, order_id, display_id, customer_id, customer_name, customer_contact, reason, description,
          unboxing_video_url, items, refund_amount, status)
       VALUES ($1, $2, 'IDP-spend', $3, 'x', 'x', 'x', 'x', 'x', '[]'::jsonb, 25000, 'refunded')`,
      [claimId, spend.orderId, source.customerId]
    )
    await applyReturnClaimRefund(claimId)
    await applyReturnClaimRefund(claimId)
    await expect(getPointsSummary(source.customerId)).resolves.toMatchObject({ activeBalance: 60 })

    await applyPaymentRefund(spend.orderId)
    await expect(getPointsSummary(source.customerId)).resolves.toMatchObject({ activeBalance: 100 })
  })

  test("the ledger rejects a second earn for the same order", async () => {
    const { customerId, orderId } = await seedOrder({ key: "unique" })
    await ensureEarnForOrder(orderId)
    await expect(
      client.query(
        `INSERT INTO interdispo_points_ledger (id, customer_id, order_id, entry_type, status, points)
         VALUES ($1, $2, $3, 'earn', 'pending', 5)`,
        [`${P}dup`, customerId, orderId]
      )
    ).rejects.toThrow(/uq_points_ledger_order_earn_redeem/)
  })
})

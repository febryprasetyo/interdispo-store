import { checkoutInput, closeAll, db, partition, seedProduct, uid } from "./helpers"
import { completeServerAuthoritativeCheckout } from "../../src/lib/checkout/checkout-service"
import { CheckoutError } from "../../src/lib/checkout/types"
import { releaseReservationsAndCancelOrder } from "../../src/lib/providers/midtrans/webhook-processor"
import { refreshPointsAccount, withTransaction } from "../../src/lib/loyalty/ledger-store"

jest.setTimeout(60_000)

afterAll(closeAll)

const errorCode = (e: unknown) =>
  e instanceof CheckoutError ? e.code : (e as { code?: string })?.code ?? String(e)

/** A registered customer holding `points` active, unspent points from one earlier order. */
async function seedMember(points: number) {
  const customerId = uid("cus_pts")
  await db.query(`INSERT INTO customer (id, email, has_account) VALUES ($1, $2, TRUE)`, [
    customerId,
    `${customerId}@example.test`,
  ])
  await db.query(
    `INSERT INTO interdispo_points_ledger
       (id, customer_id, entry_type, status, points, remaining, expires_at, created_by)
     VALUES ($1, $2, 'opening', 'active', $3, $3, NOW() + INTERVAL '40 days', 'test')`,
    [uid("ptl"), customerId, points]
  )
  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO interdispo_points_account (customer_id) VALUES ($1) ON CONFLICT DO NOTHING`,
      [customerId]
    )
    await refreshPointsAccount(client, customerId)
  })
  return customerId
}

async function balance(customerId: string) {
  const res = await db.query<{ active_balance: number }>(
    `SELECT active_balance FROM interdispo_points_account WHERE customer_id = $1`,
    [customerId]
  )
  return res.rows[0]?.active_balance ?? 0
}

describe("Poin Dispo at checkout", () => {
  test("10 parallel checkouts spending the same balance: exactly one succeeds", async () => {
    const product = await seedProduct({ stock: 100, price: 50000 })
    const customerId = await seedMember(100)
    const inputs = await Promise.all(
      Array.from({ length: 10 }, async () => ({
        ...(await checkoutInput([{ variantId: product.variantId, quantity: 1 }])),
        customerId,
        pointsToRedeem: 60,
      }))
    )

    const { ok, errors } = partition(await Promise.allSettled(inputs.map((i) => completeServerAuthoritativeCheckout(i))))

    expect(ok).toHaveLength(1)
    expect(new Set(errors.map(errorCode))).toEqual(new Set(["POINTS_BALANCE_CHANGED"]))
    expect(await balance(customerId)).toBe(40)

    const order = ok[0]
    expect(order.pointsRedeemed).toBe(60)
    expect(order.pointsDiscountAmount).toBe(6000)
    expect(order.grossAmount).toBe(50000 - 6000 + order.shippingFee + order.insuranceFee)

    // The amount charged at Midtrans comes from order_summary.totals.total.
    const totals = await db.query<{ total: number }>(
      `SELECT (totals->>'total')::numeric AS total FROM order_summary WHERE order_id = $1`,
      [order.orderId]
    )
    expect(Number(totals.rows[0].total)).toBe(order.grossAmount)
    const meta = await db.query(
      `SELECT points_redeemed, points_discount_amount::int AS amount FROM interdispo_order_meta WHERE order_id = $1`,
      [order.orderId]
    )
    expect(meta.rows[0]).toEqual({ points_redeemed: 60, amount: 6000 })
  })

  test("points cannot exceed the share of the product amount; guests cannot use points", async () => {
    const product = await seedProduct({ stock: 100, price: 20000 })
    const customerId = await seedMember(500)

    // 50% of Rp20.000 = Rp10.000 = 100 points at Rp100 each.
    const tooMany = { ...(await checkoutInput([{ variantId: product.variantId, quantity: 1 }])), customerId, pointsToRedeem: 101 }
    await expect(completeServerAuthoritativeCheckout(tooMany)).rejects.toMatchObject({ code: "POINTS_BALANCE_CHANGED" })

    const belowMin = { ...(await checkoutInput([{ variantId: product.variantId, quantity: 1 }])), customerId, pointsToRedeem: 10 }
    await expect(completeServerAuthoritativeCheckout(belowMin)).rejects.toMatchObject({ code: "POINTS_BELOW_MINIMUM" })

    const guest = { ...(await checkoutInput([{ variantId: product.variantId, quantity: 1 }])), pointsToRedeem: 60 }
    await expect(completeServerAuthoritativeCheckout(guest)).rejects.toMatchObject({ code: "POINTS_NOT_ALLOWED" })

    expect(await balance(customerId)).toBe(500)
  })

  test("canceling the unpaid order gives the points back once, keeping their expiry", async () => {
    const product = await seedProduct({ stock: 100, price: 50000 })
    const customerId = await seedMember(100)
    const order = await completeServerAuthoritativeCheckout({
      ...(await checkoutInput([{ variantId: product.variantId, quantity: 1 }])),
      customerId,
      pointsToRedeem: 80,
    })
    expect(await balance(customerId)).toBe(20)

    for (let i = 0; i < 2; i += 1) {
      await withTransaction((client) => releaseReservationsAndCancelOrder(client, order.orderId, "expire"))
    }
    expect(await balance(customerId)).toBe(100)

    const rows = await db.query(
      `SELECT r.points, r.remaining, r.expires_at = o.expires_at AS same_expiry
       FROM interdispo_points_ledger r
       JOIN interdispo_points_ledger o ON o.customer_id = r.customer_id AND o.entry_type = 'opening'
       WHERE r.order_id = $1 AND r.entry_type = 'redeem_reversal'`,
      [order.orderId]
    )
    expect(rows.rows).toEqual([{ points: 80, remaining: 80, same_expiry: true }])
  })
})

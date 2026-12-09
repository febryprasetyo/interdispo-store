const mockQueueAdd = jest.fn(async () => ({ id: "job_cc" }))
jest.mock("bullmq", () => ({
  Queue: jest.fn(() => ({ add: mockQueueAdd, close: jest.fn(async () => {}) })),
  Worker: jest.fn(() => ({ on: jest.fn(), close: jest.fn(async () => {}) })),
  UnrecoverableError: class UnrecoverableError extends Error {},
}))

import { checkoutInput, closeAll, db, partition, seedProduct, stockLevel } from "./helpers"
import { completeServerAuthoritativeCheckout } from "../../src/lib/checkout/checkout-service"
import { releaseExpiredOrders } from "../../src/lib/checkout/expired-orders-service"
import { chargeGuestOrder } from "../../src/lib/payments"
import { processMidtransNotification } from "../../src/lib/providers/midtrans"

jest.setTimeout(60_000)
afterAll(closeAll)
beforeEach(() => mockQueueAdd.mockClear())

/** A real order (checkout) with one pending QRIS attempt (mock gateway). */
async function pendingOrder(quantity = 2) {
  const product = await seedProduct({ stock: 50 })
  const order = await completeServerAuthoritativeCheckout(
    await checkoutInput([{ variantId: product.variantId, quantity }])
  )
  const { attempt } = await chargeGuestOrder({ displayId: order.displayId, token: order.guestToken, channel: "qris" })
  return { product, order, attempt, quantity }
}

const settlement = (midtransOrderId: string, gross: number) => ({
  order_id: midtransOrderId,
  status_code: "200",
  gross_amount: String(gross),
  transaction_status: "settlement",
  fraud_status: "accept",
  transaction_id: `trx_${midtransOrderId}`,
})

async function orderState(orderId: string) {
  const res = await db.query<{ order_status: string; payment_status: string }>(
    `SELECT o.status AS order_status, m.payment_status
     FROM "order" o JOIN interdispo_order_meta m ON m.order_id = o.id WHERE o.id = $1`,
    [orderId]
  )
  return res.rows[0]
}

async function paidEmailLogs(orderId: string): Promise<number> {
  const res = await db.query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM interdispo_notification_logs WHERE order_id = $1 AND event_type = 'payment_paid'`,
    [orderId]
  )
  return res.rows[0].n
}

/**
 * Locks the order's interdispo_order_meta row, starts `run`, waits until `waiters` sessions are
 * blocked on the charge-lease UPDATE for that row, then releases the lock and returns run's result.
 */
async function withOrderMetaRowHeld<T>(orderId: string, waiters: number, run: () => Promise<T>): Promise<T> {
  const gate = await db.connect()
  let released = false
  const release = async () => {
    if (released) return
    released = true
    await gate.query("COMMIT")
    gate.release()
  }
  try {
    await gate.query("BEGIN")
    await gate.query(`SELECT 1 FROM interdispo_order_meta WHERE order_id = $1 FOR UPDATE`, [orderId])
    const pending = run()
    const deadline = Date.now() + 20_000
    for (;;) {
      const res = await db.query<{ n: number }>(
        `SELECT COUNT(*)::int AS n FROM pg_stat_activity
         WHERE wait_event_type = 'Lock' AND query LIKE '%SET charge_lease_until = NOW()%'`
      )
      if (res.rows[0].n >= waiters) break
      if (Date.now() > deadline) {
        await release()
        await pending
        throw new Error(`only ${res.rows[0].n}/${waiters} charge requests reached the lease UPDATE`)
      }
      await new Promise((r) => setTimeout(r, 25))
    }
    await release()
    return await pending
  } finally {
    await release().catch(() => {})
  }
}

describe("Zero Duplicate Payment (AC-3)", () => {
  test("20 parallel settlement webhooks: one transition, stock committed once, one notification", async () => {
    const { product, order, attempt, quantity } = await pendingOrder(2)
    const body = settlement(attempt.midtrans_order_id, order.grossAmount)

    const { ok, errors } = partition(
      await Promise.allSettled(Array.from({ length: 20 }, () => processMidtransNotification(body)))
    )

    expect(errors).toEqual([])
    expect(ok.filter((r) => !r.idempotent)).toHaveLength(1)
    expect(ok.every((r) => r.status === "settlement")).toBe(true)
    expect(await orderState(order.orderId)).toMatchObject({ payment_status: "settlement" })
    // Reservation converted into a real deduction exactly once.
    expect(await stockLevel(product)).toEqual({ stocked: 50 - quantity, reserved: 0 })
    expect(await paidEmailLogs(order.orderId)).toBeLessThanOrEqual(1)
    expect(mockQueueAdd.mock.calls.length).toBeLessThanOrEqual(1)
  })

  test("10 parallel charge requests for one order: one wins, the rest get 409, exactly one pending attempt", async () => {
    const product = await seedProduct({ stock: 50 })
    const order = await completeServerAuthoritativeCheckout(
      await checkoutInput([{ variantId: product.variantId, quantity: 1 }])
    )
    // Hold the order_meta row until all 10 requests are queued on the lease UPDATE, so they truly
    // overlap. Without this, a fast mock charge can finish and release the lease before a slow
    // request arrives, which is a legitimate sequential method change (2 wins), not a race.
    const results = await withOrderMetaRowHeld(order.orderId, 10, () =>
      Promise.allSettled(
        Array.from({ length: 10 }, (_, i) =>
          chargeGuestOrder({ displayId: order.displayId, token: order.guestToken, channel: i % 2 ? "qris" : "gopay" })
        )
      )
    )
    const { ok, errors } = partition(results)
    // One request wins the per-order charge lease; the rest get a clean 409, never a raw DB error (500).
    expect(ok).toHaveLength(1)
    expect(errors.map((e) => (e as { code?: string }).code)).toEqual(Array(9).fill("PAYMENT_IN_PROGRESS"))
    const pending = await db.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM interdispo_payment_attempts WHERE order_id = $1 AND transaction_status = 'pending'`,
      [order.orderId]
    )
    expect(pending.rows[0].n).toBe(1)
    const lease = await db.query(`SELECT charge_lease_until FROM interdispo_order_meta WHERE order_id = $1`, [order.orderId])
    expect(lease.rows[0].charge_lease_until).toBeNull()
  })

  test("a sequential method change still works after the lease is released", async () => {
    const product = await seedProduct({ stock: 50 })
    const order = await completeServerAuthoritativeCheckout(
      await checkoutInput([{ variantId: product.variantId, quantity: 1 }])
    )
    const first = await chargeGuestOrder({ displayId: order.displayId, token: order.guestToken, channel: "qris" })
    const second = await chargeGuestOrder({ displayId: order.displayId, token: order.guestToken, channel: "gopay" })
    expect(second.attempt.attempt_no).toBe(first.attempt.attempt_no + 1)
    const rows = await db.query<{ attempt_no: number; transaction_status: string }>(
      `SELECT attempt_no, transaction_status FROM interdispo_payment_attempts WHERE order_id = $1 ORDER BY attempt_no`,
      [order.orderId]
    )
    expect(rows.rows.map((r) => r.transaction_status)).toEqual(["cancel", "pending"])
  })
})

describe("Race: payment arrives exactly when the order expires", () => {
  async function expireAttempt(attemptId: string) {
    await db.query(`UPDATE interdispo_payment_attempts SET expires_at = NOW() - INTERVAL '1 minute' WHERE id = $1`, [attemptId])
  }

  test("settlement first: the expiry job leaves the paid order alone", async () => {
    const { product, order, attempt, quantity } = await pendingOrder(3)
    await processMidtransNotification(settlement(attempt.midtrans_order_id, order.grossAmount))
    await expireAttempt(attempt.id)
    await releaseExpiredOrders({ limit: 200 })

    expect(await orderState(order.orderId)).toMatchObject({ payment_status: "settlement" })
    expect((await orderState(order.orderId)).order_status).not.toBe("canceled")
    expect(await stockLevel(product)).toEqual({ stocked: 50 - quantity, reserved: 0 })
  })

  test("expiry first: a late settlement is recorded but the order stays canceled and stock is not deducted (needs refund/restore policy)", async () => {
    const { product, order, attempt } = await pendingOrder(3)
    await expireAttempt(attempt.id)
    await releaseExpiredOrders({ limit: 200 })
    expect(await stockLevel(product)).toEqual({ stocked: 50, reserved: 0 })

    const late = await processMidtransNotification(settlement(attempt.midtrans_order_id, order.grossAmount))

    // Documented current behaviour (QA finding, product decision pending): money is taken,
    // the order remains canceled and the released stock is not taken back.
    expect(late).toMatchObject({ ok: true, idempotent: false, status: "settlement" })
    expect(await orderState(order.orderId)).toEqual({ order_status: "canceled", payment_status: "settlement" })
    expect(await stockLevel(product)).toEqual({ stocked: 50, reserved: 0 })
  })

  test("in parallel, the outcome is always one of the two documented states and no reservation leaks", async () => {
    const runs = await Promise.all(Array.from({ length: 6 }, () => pendingOrder(1)))
    for (const r of runs) await expireAttempt(r.attempt.id)

    await Promise.allSettled([
      releaseExpiredOrders({ limit: 200 }),
      ...runs.map((r) => processMidtransNotification(settlement(r.attempt.midtrans_order_id, r.order.grossAmount))),
    ])

    for (const r of runs) {
      const state = await orderState(r.order.orderId)
      const level = await stockLevel(r.product)
      expect(state.payment_status).toBe("settlement")
      expect(level.reserved).toBe(0)
      if (state.order_status === "canceled") expect(level.stocked).toBe(50)
      else expect(level.stocked).toBe(49)
    }
  })
})

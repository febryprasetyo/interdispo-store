// Notifications are queued for real orders; keep them off Redis / Resend / WAHA.
jest.mock("bullmq", () => ({
  Queue: jest.fn(() => ({ add: jest.fn(async () => ({ id: "job_cc" })), close: jest.fn(async () => {}) })),
  Worker: jest.fn(() => ({ on: jest.fn(), close: jest.fn(async () => {}) })),
  UnrecoverableError: class UnrecoverableError extends Error {},
}))

import { checkoutInput, closeAll, db, seedProduct, uid } from "./helpers"
import { completeServerAuthoritativeCheckout } from "../../src/lib/checkout/checkout-service"
import { chargeGuestOrder } from "../../src/lib/payments"
import { processMidtransNotification } from "../../src/lib/providers/midtrans"
import { releaseReservationsAndCancelOrder } from "../../src/lib/providers/midtrans/webhook-processor"
import { withTransaction } from "../../src/lib/loyalty/ledger-store"
import { applyReturnClaimRefund, computeClawbackPoints, runPointsMaintenance } from "../../src/lib/loyalty"

jest.setTimeout(120_000)
afterAll(closeAll)

const PRICE = 600_000

/**
 * Whole Poin Dispo life of one member on the real checkout, payment and ledger code:
 * buy -> pay -> deliver -> active -> spend -> cancel -> points back -> spend and pay -> return refund.
 */
describe("Poin Dispo end to end", () => {
  test("earn, activate, spend, cancel, and a partial return refund keep the balance right", async () => {
    const product = await seedProduct({ stock: 20, price: PRICE })
    const customerId = uid("cus_e2e")
    await db.query(`INSERT INTO customer (id, email, has_account) VALUES ($1, $2, TRUE)`, [
      customerId,
      `${customerId}@example.test`,
    ])

    const balance = async () => {
      const res = await db.query<{ active_balance: number; pending_balance: number }>(
        `SELECT active_balance, pending_balance FROM interdispo_points_account WHERE customer_id = $1`,
        [customerId]
      )
      return res.rows[0] ?? { active_balance: 0, pending_balance: 0 }
    }

    const checkout = async (pointsToRedeem?: number) =>
      completeServerAuthoritativeCheckout({
        ...(await checkoutInput([{ variantId: product.variantId, quantity: 1 }])),
        customerId,
        ...(pointsToRedeem ? { pointsToRedeem } : {}),
      })

    const pay = async (order: Awaited<ReturnType<typeof checkout>>) => {
      const { attempt } = await chargeGuestOrder({ displayId: order.displayId, token: order.guestToken, channel: "qris" })
      await processMidtransNotification({
        order_id: attempt.midtrans_order_id,
        status_code: "200",
        gross_amount: String(order.grossAmount),
        transaction_status: "settlement",
        fraud_status: "accept",
        transaction_id: `trx_${attempt.midtrans_order_id}`,
      })
      await runPointsMaintenance(500)
    }

    /** Parcel delivered long enough ago that the return window has passed. */
    const deliver = async (orderId: string, displayId: string) => {
      const updated = await db.query(
        `UPDATE interdispo_shipments SET delivered_at = NOW() - INTERVAL '30 days', status = 'delivered' WHERE order_id = $1`,
        [orderId]
      )
      if ((updated.rowCount ?? 0) === 0) {
        await db.query(
          `INSERT INTO interdispo_shipments
             (id, order_id, display_id, provider_mode, courier_code, courier_service_code, courier_name, service_name,
              shipping_fee, status, area_id, destination_snapshot, delivered_at)
           VALUES ($1, $2, $3, 'mock', 'jne', 'reg', 'JNE', 'REG', 0, 'delivered', 'area_jkt_cakung', '{}'::jsonb,
                   NOW() - INTERVAL '30 days')`,
          [uid("shp"), orderId, displayId]
        )
      }
    }

    // 1. Buy and pay: 600.000 of products earns 60 pending points.
    const orderA = await checkout()
    await pay(orderA)
    expect(await balance()).toEqual({ active_balance: 0, pending_balance: 60 })

    // 2. Delivered and past the return window: the points become active.
    await deliver(orderA.orderId, orderA.displayId)
    await runPointsMaintenance(500)
    expect(await balance()).toEqual({ active_balance: 60, pending_balance: 0 })

    // 3. Spend 50 on an order that is then canceled unpaid: the 50 come back.
    const orderB = await checkout(50)
    expect(orderB.pointsDiscountAmount).toBe(5000)
    expect(orderB.grossAmount).toBe(PRICE - 5000 + orderB.shippingFee + orderB.insuranceFee)
    expect((await balance()).active_balance).toBe(10)
    await withTransaction((client) => releaseReservationsAndCancelOrder(client, orderB.orderId, "cancel"))
    expect((await balance()).active_balance).toBe(60)

    // 4. Spend 50 again and pay: the earn is on the product amount after the points discount.
    const orderC = await checkout(50)
    await pay(orderC)
    const earnC = await db.query<{ points: number; basis_amount: string }>(
      `SELECT points, basis_amount::text FROM interdispo_points_ledger WHERE order_id = $1 AND entry_type = 'earn'`,
      [orderC.orderId]
    )
    expect(earnC.rows[0]).toEqual({ points: 59, basis_amount: String(PRICE - 5000) })
    expect(await balance()).toEqual({ active_balance: 10, pending_balance: 59 })

    // 5. Half the product refunded through a return claim: a share of the earn is taken back
    //    and a share of the spent points is returned (with their original expiry).
    const claimId = uid("rc")
    await db.query(
      `INSERT INTO interdispo_return_claims
         (id, order_id, display_id, customer_id, customer_name, customer_contact, reason, description,
          unboxing_video_url, items, refund_amount, status)
       VALUES ($1, $2, $3, $4, 'x', 'x', 'x', 'x', 'x', '[]'::jsonb, 300000, 'refunded')`,
      [claimId, orderC.orderId, orderC.displayId, customerId]
    )
    await applyReturnClaimRefund(claimId)
    await applyReturnClaimRefund(claimId) // replay: no change
    const clawback = computeClawbackPoints({ earnedPoints: 59, basis: PRICE - 5000, refundAmount: 300000, alreadyClawedBack: 0 })
    const reversal = await db.query<{ points: number }>(
      `SELECT points FROM interdispo_points_ledger WHERE order_id = $1 AND entry_type = 'redeem_reversal'`,
      [orderC.orderId]
    )
    expect(reversal.rows).toEqual([{ points: 25 }])

    await deliver(orderC.orderId, orderC.displayId)
    await runPointsMaintenance(500)
    expect(await balance()).toEqual({ active_balance: 10 + 25 + 59 - clawback, pending_balance: 0 })
  })
})

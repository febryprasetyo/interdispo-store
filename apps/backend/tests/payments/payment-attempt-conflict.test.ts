import {
  isOnePendingConflict,
  ONE_PENDING_INDEX,
} from "../../src/lib/payments/payment-attempt-conflict"

describe("isOnePendingConflict", () => {
  test("detects unique violation on the one-pending-per-order index", () => {
    expect(isOnePendingConflict({ code: "23505", constraint: ONE_PENDING_INDEX })).toBe(true)
  })

  test.each([
    ["other unique constraint", { code: "23505", constraint: "interdispo_payment_attempts_midtrans_order_id_key" }],
    ["other error code", { code: "23503", constraint: ONE_PENDING_INDEX }],
    ["plain Error", new Error("boom")],
    ["null", null],
    ["string", "23505"],
  ])("returns false for %s", (_label, err) => {
    expect(isOnePendingConflict(err)).toBe(false)
  })
})

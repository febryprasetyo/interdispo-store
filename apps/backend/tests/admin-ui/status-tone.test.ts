import {
  fulfillmentStatusTone,
  orderStatusTone,
  paymentStatusTone,
  returnStatusTone,
} from "../../src/admin/lib/status-tone"

describe("orderStatusTone", () => {
  it.each([
    ["completed", "success"],
    ["pending", "warning"],
    ["requires_action", "danger"],
    ["canceled", "danger"],
    ["draft", "neutral"],
    ["archived", "neutral"],
  ])("%s -> %s", (status, tone) => {
    expect(orderStatusTone(status)).toBe(tone)
  })
})

describe("paymentStatusTone (Medusa + Midtrans)", () => {
  it.each([
    ["captured", "success"],
    ["settlement", "success"],
    ["capture", "success"],
    ["authorized", "info"],
    ["partially_captured", "info"],
    ["not_paid", "warning"],
    ["awaiting", "warning"],
    ["pending", "warning"],
    ["awaiting_method", "warning"],
    ["requires_action", "danger"],
    ["canceled", "danger"],
    ["expire", "danger"],
    ["deny", "danger"],
    ["failure", "danger"],
    ["refunded", "neutral"],
    ["partially_refunded", "neutral"],
  ])("%s -> %s", (status, tone) => {
    expect(paymentStatusTone(status)).toBe(tone)
  })
})

describe("fulfillmentStatusTone (Medusa + Biteship)", () => {
  it.each([
    ["not_fulfilled", "warning"],
    ["partially_fulfilled", "info"],
    ["fulfilled", "info"],
    ["shipped", "info"],
    ["delivered", "success"],
    ["canceled", "danger"],
    ["awaiting_shipment", "warning"],
    ["confirmed", "info"],
    ["picking_up", "info"],
    ["picked", "success"],
    ["dropping_off", "success"],
    ["returned", "danger"],
    ["cancelled", "danger"],
  ])("%s -> %s", (status, tone) => {
    expect(fulfillmentStatusTone(status)).toBe(tone)
  })
})

describe("returnStatusTone (Medusa returns + unboxing claims)", () => {
  it.each([
    ["requested", "warning"],
    ["pending_review", "warning"],
    ["received", "info"],
    ["approved", "info"],
    ["refunded", "success"],
    ["rejected", "danger"],
    ["canceled", "danger"],
  ])("%s -> %s", (status, tone) => {
    expect(returnStatusTone(status)).toBe(tone)
  })
})

describe("unknown and messy input", () => {
  const all = [orderStatusTone, paymentStatusTone, fulfillmentStatusTone, returnStatusTone]

  it.each(all.map((fn) => [fn.name, fn] as const))("%s maps unknown, empty and nullish to neutral", (_name, fn) => {
    expect(fn("something_new")).toBe("neutral")
    expect(fn("")).toBe("neutral")
    expect(fn(null)).toBe("neutral")
    expect(fn(undefined)).toBe("neutral")
  })

  it("ignores case and surrounding whitespace", () => {
    expect(paymentStatusTone("  Settlement ")).toBe("success")
    expect(orderStatusTone("COMPLETED")).toBe("success")
  })
})

import {
  countUnread,
  keysToRing,
  mergeAlerts,
  nextSince,
  takeFreshAlerts,
  titleWithCount,
  trimSeen,
} from "../../src/admin/components/order-alerts/alert-state"
import type { OrderAlert } from "../../src/admin/components/order-alerts/types"

const alert = (id: string, kind: OrderAlert["kind"] = "new_order"): OrderAlert => ({
  key: `${id}:${kind}`,
  kind,
  order_id: id,
  display_id: `INV-${id}`,
  amount: 150000,
  occurred_at: "2026-12-16T02:00:00.000Z",
})

describe("order alert state", () => {
  it("moves the cursor back by the overlap window", () => {
    expect(nextSince("2026-12-16T02:00:00.000Z", 120_000)).toBe("2026-12-16T01:58:00.000Z")
  })

  it("returns only alerts not seen before, so the overlap never rings twice", () => {
    const seen = new Set<string>()
    expect(takeFreshAlerts([alert("a"), alert("b")], seen)).toHaveLength(2)
    expect(takeFreshAlerts([alert("a"), alert("b"), alert("a", "paid")], seen)).toEqual([
      alert("a", "paid"),
    ])
  })

  it("trims the oldest seen keys", () => {
    const seen = new Set(["1", "2", "3"])
    trimSeen(seen, 2)
    expect([...seen]).toEqual(["2", "3"])
  })

  it("puts fresh alerts on top as unread and caps the list", () => {
    const merged = mergeAlerts([{ ...alert("old"), read: true, received_at: 1 }], [alert("new")], 2, 2)
    expect(merged.map((a) => a.order_id)).toEqual(["new", "old"])
    expect(countUnread(merged)).toBe(1)
    expect(mergeAlerts(merged, [alert("x"), alert("y")], 3, 2).map((a) => a.order_id)).toEqual(["x", "y"])
  })

  it("prefixes the window title with the unread count and removes it again", () => {
    expect(titleWithCount("Pesanan | Interdispo", 3)).toBe("(3) Pesanan | Interdispo")
    expect(titleWithCount("(3) Pesanan | Interdispo", 5)).toBe("(5) Pesanan | Interdispo")
    expect(titleWithCount("(5) Pesanan | Interdispo", 0)).toBe("Pesanan | Interdispo")
  })

  it("rings only keys no other tab has rung", () => {
    expect(keysToRing(["a:new_order", "b:paid"], ["a:new_order"])).toEqual(["b:paid"])
  })
})

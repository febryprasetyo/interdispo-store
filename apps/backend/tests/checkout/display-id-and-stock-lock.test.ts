import type { PoolClient } from "pg"
import { allocateDisplayId, generateDisplayId } from "../../src/lib/checkout/display-id"
import { lockAndVerifyStock } from "../../src/lib/checkout/checkout-items"
import type { ResolvedCheckoutItem } from "../../src/lib/checkout/order-persistence"

function fakeClient(handler: (sql: string, params: unknown[]) => { rows: unknown[] }) {
  const calls: Array<{ sql: string; params: unknown[] }> = []
  const client = {
    query: jest.fn(async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params })
      return handler(sql, params)
    }),
  } as unknown as PoolClient
  return { client, calls }
}

describe("display id", () => {
  test("uses the WIB date and a 4-hex suffix", () => {
    // 2026-12-08 20:30 UTC is already 2026-12-09 in WIB.
    expect(generateDisplayId(new Date("2026-12-08T20:30:00Z"))).toMatch(/^IDP-20261209-[0-9A-F]{4}$/)
  })

  test("skips taken candidates and locks each candidate before checking it", async () => {
    const taken = new Set(["IDP-20261208-AAAA", "IDP-20261208-BBBB"])
    const { client, calls } = fakeClient((sql, params) =>
      sql.includes("FROM interdispo_order_meta") && taken.has(String(params[0])) ? { rows: [{ "?column?": 1 }] } : { rows: [] }
    )
    const queue = ["IDP-20261208-AAAA", "IDP-20261208-BBBB", "IDP-20261208-CCCC"]
    await expect(allocateDisplayId(client, () => queue.shift() as string)).resolves.toBe("IDP-20261208-CCCC")
    expect(calls.map((c) => (c.sql.includes("advisory") ? "lock" : "check"))).toEqual([
      "lock", "check", "lock", "check", "lock", "check",
    ])
    expect(calls[0].params).toEqual(["display_id:IDP-20261208-AAAA"])
  })

  test("gives up with 503 after repeated collisions", async () => {
    const { client } = fakeClient((sql) => (sql.includes("FROM interdispo_order_meta") ? { rows: [{}] } : { rows: [] }))
    await expect(allocateDisplayId(client, () => "IDP-20261208-AAAA")).rejects.toMatchObject({
      status: 503,
      code: "DISPLAY_ID_EXHAUSTED",
    })
  })
})

describe("lockAndVerifyStock", () => {
  const line = (inventoryItemId: string | null, quantity = 1, extra: Partial<ResolvedCheckoutItem["variant"]> = {}) =>
    ({
      item: { variantId: `var_${inventoryItemId}`, quantity },
      unitPrice: 1000,
      variant: {
        variant_id: `var_${inventoryItemId}`,
        product_id: "p",
        product_title: `Produk ${inventoryItemId}`,
        variant_title: null,
        sku: `SKU-${inventoryItemId}`,
        thumbnail: null,
        weight: 100,
        manage_inventory: true,
        allow_backorder: false,
        unit_price: 1000,
        inventory_item_id: inventoryItemId,
        location_id: inventoryItemId ? "loc_1" : null,
        stocked_quantity: 10,
        reserved_quantity: 0,
        ...extra,
      },
    }) as ResolvedCheckoutItem

  test("locks inventory rows in sorted order regardless of cart order", async () => {
    const { client, calls } = fakeClient(() => ({ rows: [{ stocked_quantity: "10", reserved_quantity: "0" }] }))
    await lockAndVerifyStock(client, [line("inv_c"), line("inv_a"), line("inv_b")])
    expect(calls.map((c) => c.params[0])).toEqual(["inv_a", "inv_b", "inv_c"])
    expect(calls.every((c) => c.sql.includes("FOR UPDATE"))).toBe(true)
  })

  test("skips lines whose inventory is not managed", async () => {
    const { client, calls } = fakeClient(() => ({ rows: [] }))
    await lockAndVerifyStock(client, [line("inv_b", 5, { manage_inventory: false })])
    expect(calls).toHaveLength(0)
  })

  test("still checks managed stock when backorder is allowed (reservation would break the oversell constraint)", async () => {
    const { client, calls } = fakeClient(() => ({ rows: [{ stocked_quantity: "0", reserved_quantity: "0" }] }))
    await expect(lockAndVerifyStock(client, [line("inv_a", 1, { allow_backorder: true })])).rejects.toMatchObject({
      status: 409,
      code: "INSUFFICIENT_STOCK",
    })
    expect(calls).toHaveLength(1)
  })

  test("reports every short line, including variants without an inventory level", async () => {
    const { client } = fakeClient(() => ({ rows: [{ stocked_quantity: "3", reserved_quantity: "2" }] }))
    await expect(lockAndVerifyStock(client, [line("inv_a", 2), line(null, 1)])).rejects.toMatchObject({
      status: 409,
      code: "INSUFFICIENT_STOCK",
      details: {
        items: [
          expect.objectContaining({ sku: "SKU-null", available: 0, requested: 1 }),
          expect.objectContaining({ sku: "SKU-inv_a", available: 1, requested: 2 }),
        ],
      },
    })
  })
})

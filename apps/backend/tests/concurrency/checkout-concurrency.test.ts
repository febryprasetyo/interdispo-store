import { checkoutInput, closeAll, db, partition, seedProduct, stockLevel, uid } from "./helpers"
import { completeServerAuthoritativeCheckout } from "../../src/lib/checkout/checkout-service"
import { CheckoutError } from "../../src/lib/checkout/types"

jest.setTimeout(60_000)

afterAll(closeAll)

const errorCode = (e: unknown) =>
  e instanceof CheckoutError ? e.code : (e as { code?: string })?.code ?? String(e)

describe("Zero Double Order (AC-2)", () => {
  test("50 parallel checkouts with the same Idempotency-Key create exactly one order", async () => {
    const product = await seedProduct({ stock: 100 })
    const key = uid("idem_same")
    const input = await checkoutInput([{ variantId: product.variantId, quantity: 2 }], key)

    const { ok, errors } = partition(
      await Promise.allSettled(Array.from({ length: 50 }, () => completeServerAuthoritativeCheckout(input)))
    )

    expect(errors.map(errorCode)).toEqual([])
    expect(new Set(ok.map((r) => r.orderId)).size).toBe(1)
    expect(new Set(ok.map((r) => r.displayId)).size).toBe(1)
    expect(ok.filter((r) => !r.idempotent)).toHaveLength(1)

    const meta = await db.query(`SELECT COUNT(*)::int AS n FROM interdispo_order_meta WHERE idempotency_key = $1`, [key])
    expect(meta.rows[0].n).toBe(1)
    expect(await stockLevel(product)).toEqual({ stocked: 100, reserved: 2 })
  })
})

describe("Zero Overselling (AC-1)", () => {
  test("stock 10, 100 parallel buyers: exactly 10 succeed and reserved never exceeds stocked", async () => {
    const product = await seedProduct({ stock: 10 })
    const inputs = await Promise.all(
      Array.from({ length: 100 }, () => checkoutInput([{ variantId: product.variantId, quantity: 1 }]))
    )

    const { ok, errors } = partition(await Promise.allSettled(inputs.map((i) => completeServerAuthoritativeCheckout(i))))

    expect(ok).toHaveLength(10)
    expect(errors).toHaveLength(90)
    expect(new Set(errors.map(errorCode))).toEqual(new Set(["INSUFFICIENT_STOCK"]))
    const level = await stockLevel(product)
    expect(level).toEqual({ stocked: 10, reserved: 10 })

    const reservations = await db.query(
      `SELECT COALESCE(SUM(quantity), 0)::int AS n FROM reservation_item WHERE inventory_item_id = $1 AND deleted_at IS NULL`,
      [product.inventoryItemId]
    )
    expect(reservations.rows[0].n).toBe(10)
  })

  test("carts holding the same products in opposite order never deadlock", async () => {
    const a = await seedProduct({ stock: 1000 })
    const b = await seedProduct({ stock: 1000 })
    const inputs = await Promise.all(
      Array.from({ length: 40 }, (_, i) =>
        checkoutInput(
          i % 2 === 0
            ? [{ variantId: a.variantId, quantity: 1 }, { variantId: b.variantId, quantity: 1 }]
            : [{ variantId: b.variantId, quantity: 1 }, { variantId: a.variantId, quantity: 1 }]
        )
      )
    )

    const { ok, errors } = partition(await Promise.allSettled(inputs.map((i) => completeServerAuthoritativeCheckout(i))))

    expect(errors.map(errorCode)).toEqual([])
    expect(ok).toHaveLength(40)
    expect(await stockLevel(a)).toEqual({ stocked: 1000, reserved: 40 })
    expect(await stockLevel(b)).toEqual({ stocked: 1000, reserved: 40 })
  })
})

describe("Race: admin stock edit (opname) while checkouts run", () => {
  // Simulates the field-level UPDATE that Medusa's inventory module issues for
  // POST /admin/inventory-items/:id/location-levels/:location_id (absolute stocked_quantity).
  test("an absolute stock edit never loses reservations made by concurrent checkouts", async () => {
    const product = await seedProduct({ stock: 30 })
    const inputs = await Promise.all(
      Array.from({ length: 40 }, () => checkoutInput([{ variantId: product.variantId, quantity: 1 }]))
    )
    const opname = (async () => {
      await new Promise((r) => setTimeout(r, 5))
      await db.query(
        `UPDATE inventory_level SET stocked_quantity = 35, raw_stocked_quantity = $3::jsonb, updated_at = NOW()
         WHERE inventory_item_id = $1 AND location_id = $2`,
        [product.inventoryItemId, product.locationId, JSON.stringify({ value: "35", precision: 20 })]
      )
    })()

    const [settled] = await Promise.all([
      Promise.allSettled(inputs.map((i) => completeServerAuthoritativeCheckout(i))),
      opname,
    ])
    const { ok, errors } = partition(settled)

    const level = await stockLevel(product)
    expect(level.stocked).toBe(35)
    expect(level.reserved).toBe(ok.length)
    expect(level.reserved).toBeLessThanOrEqual(level.stocked)
    expect(new Set(errors.map(errorCode))).toEqual(errors.length ? new Set(["INSUFFICIENT_STOCK"]) : new Set())
    expect(ok.length).toBeGreaterThanOrEqual(30)
  })
})

describe("Display id allocation", () => {
  test("skips a display id that already exists instead of failing the checkout", async () => {
    const { allocateDisplayId } = jest.requireActual("../../src/lib/checkout/display-id")
    const product = await seedProduct({ stock: 5 })
    const first = await completeServerAuthoritativeCheckout(
      await checkoutInput([{ variantId: product.variantId, quantity: 1 }])
    )
    const candidates = [first.displayId, "IDP-20991231-FFFF"]
    const client = await db.connect()
    try {
      await client.query("BEGIN")
      const picked = await allocateDisplayId(client, () => candidates.shift() as string)
      await client.query("ROLLBACK")
      expect(picked).toBe("IDP-20991231-FFFF")
    } finally {
      client.release()
    }
  })
})

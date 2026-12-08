import { Client } from "pg"
import * as dotenv from "dotenv"
import { getPgPool } from "../../src/lib/db"
import {
  PointsAdjustError,
  adjustCustomerPoints,
  getAdminCustomerPoints,
  getLoyaltyOverview,
  listPointsHistory,
} from "../../src/lib/loyalty"

dotenv.config()

/**
 * Admin points correction against a real database (migration 014): additions are active and
 * expire, deductions take the soonest-expiring points and never exceed the balance, and the
 * internal reason stays out of the customer's history.
 */
describe("Poin Dispo admin correction (migration 014)", () => {
  let client: Client
  const P = `dbtest_ptsadm_${Date.now()}_`
  const customerId = `${P}cus`

  beforeAll(async () => {
    client = new Client({
      connectionString:
        process.env.DIRECT_DATABASE_URL ||
        process.env.DATABASE_URL ||
        "postgres://interdispo@127.0.0.1:5436/interdispo_sandbox",
    })
    await client.connect()
    await client.query(`INSERT INTO customer (id, email, has_account) VALUES ($1, $2, true)`, [
      customerId,
      `adm@${P}test.invalid`,
    ])
  })

  afterAll(async () => {
    await client.query(`DELETE FROM interdispo_points_ledger WHERE customer_id LIKE $1`, [`${P}%`])
    await client.query(`DELETE FROM interdispo_points_account WHERE customer_id LIKE $1`, [`${P}%`])
    await client.query(`DELETE FROM customer WHERE id LIKE $1`, [`${P}%`])
    await client.end()
    await getPgPool().end()
  })

  test("adds, deducts soonest-expiring first, and refuses more than the balance", async () => {
    // An older batch that expires sooner than the admin addition.
    await client.query(
      `INSERT INTO interdispo_points_ledger
         (id, customer_id, entry_type, status, points, remaining, created_by, expires_at)
       VALUES ($1, $2, 'opening', 'active', 40, 40, 'system', NOW() + INTERVAL '10 days')`,
      [`${P}open`, customerId]
    )

    const added = await adjustCustomerPoints({
      customerId,
      points: 100,
      reason: "Kompensasi keterlambatan",
      actorEmail: "cs@test.invalid",
    })
    expect(added.activeBalance).toBe(140)

    const addRow = await client.query(
      `SELECT remaining, created_by, expires_at > NOW() + INTERVAL '300 days' AS long_expiry
       FROM interdispo_points_ledger WHERE customer_id = $1 AND entry_type = 'adjust' AND points > 0`,
      [customerId]
    )
    expect(addRow.rows[0]).toMatchObject({ remaining: 100, created_by: "cs@test.invalid", long_expiry: true })

    const after = await adjustCustomerPoints({
      customerId,
      points: -60,
      reason: "Koreksi salah input",
      actorEmail: "cs@test.invalid",
    })
    expect(after.activeBalance).toBe(80)
    const remaining = await client.query(
      `SELECT entry_type, remaining FROM interdispo_points_ledger
       WHERE customer_id = $1 AND points > 0 ORDER BY expires_at`,
      [customerId]
    )
    expect(remaining.rows).toEqual([
      { entry_type: "opening", remaining: 0 },
      { entry_type: "adjust", remaining: 80 },
    ])

    await expect(
      adjustCustomerPoints({ customerId, points: -81, reason: "Terlalu banyak", actorEmail: "cs@test.invalid" })
    ).rejects.toMatchObject({ status: 409, code: "ADJUST_EXCEEDS_BALANCE" } satisfies Partial<PointsAdjustError>)
    expect((await getAdminCustomerPoints(customerId)).activeBalance).toBe(80)
  })

  test("unknown customer is a 404", async () => {
    await expect(
      adjustCustomerPoints({ customerId: `${P}nope`, points: 5, reason: "Tes pelanggan", actorEmail: "x@test.invalid" })
    ).rejects.toMatchObject({ status: 404, code: "CUSTOMER_NOT_FOUND" })
  })

  test("customer history hides the internal reason and author; admin history shows them", async () => {
    const customerView = await listPointsHistory(customerId, 10, 0)
    const adminView = await listPointsHistory(customerId, 10, 0, { includeActor: true })
    const customerAdjust = customerView.entries.filter((e) => e.entryType === "adjust")
    const adminAdjust = adminView.entries.filter((e) => e.entryType === "adjust")
    expect(customerAdjust).toHaveLength(2)
    expect(customerAdjust.every((e) => e.reason === null && e.createdBy === undefined)).toBe(true)
    expect(adminAdjust.map((e) => e.reason).sort()).toEqual(["Kompensasi keterlambatan", "Koreksi salah input"])
    expect(adminAdjust.every((e) => e.createdBy === "cs@test.invalid")).toBe(true)
  })

  test("overview counts this customer's outstanding points", async () => {
    const overview = await getLoyaltyOverview()
    expect(overview.outstandingActivePoints).toBeGreaterThanOrEqual(80)
    expect(overview.membersWithBalance).toBeGreaterThanOrEqual(1)
    expect(overview.outstandingValueRupiah).toBe(overview.outstandingActivePoints * overview.pointValueRupiah)
  })
})

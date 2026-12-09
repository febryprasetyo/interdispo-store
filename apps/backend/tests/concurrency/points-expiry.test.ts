import { closeAll, db, uid } from "./helpers"

// Never touch Redis / Resend / WAHA: the outbox rows are real, the queue hand-off is a spy.
const enqueueEmail = jest.fn(async () => undefined)
const enqueueWa = jest.fn(async () => undefined)
jest.mock("../../src/lib/notifications/email-queue", () => ({
  EMAIL_MAX_ATTEMPTS: 5,
  enqueueEmailNotificationJob: (...args: unknown[]) => enqueueEmail(...(args as [])),
}))
jest.mock("../../src/lib/notifications/queue", () => ({
  WA_MAX_ATTEMPTS: 5,
  enqueueWaNotificationJob: (...args: unknown[]) => enqueueWa(...(args as [])),
}))

import { refreshPointsAccount, withTransaction } from "../../src/lib/loyalty/ledger-store"
import {
  expireDuePoints,
  forfeitPointsForErasureInTx,
} from "../../src/lib/loyalty/expiry-service"
import { reconcilePointsAccounts } from "../../src/lib/loyalty/reconcile-service"
import { sendExpiryReminders } from "../../src/lib/loyalty/reminder-service"

jest.setTimeout(60_000)
afterAll(closeAll)

/** 10:00 WIB today, inside the reminder send hours. */
const DAYTIME = new Date(new Date().toISOString().slice(0, 10) + "T03:00:00Z")
/** 02:00 WIB, outside the send hours. */
const NIGHT = new Date(new Date().toISOString().slice(0, 10) + "T19:00:00Z")

interface Row {
  type: string
  status?: string
  points: number
  remaining?: number | null
  expiresIn?: string | null
  reason?: string | null
}

async function seedMember(rows: Row[], opts: { email?: string; phone?: string | null } = {}) {
  const customerId = uid("cus_exp")
  await db.query(
    `INSERT INTO customer (id, email, phone, first_name, has_account) VALUES ($1, $2, $3, 'Rina', TRUE)`,
    [customerId, opts.email ?? `${customerId}@example.test`, opts.phone ?? null]
  )
  for (const row of rows) {
    await db.query(
      `INSERT INTO interdispo_points_ledger
         (id, customer_id, entry_type, status, points, remaining, reason, created_by, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'test',
               CASE WHEN $8::text IS NULL THEN NULL ELSE NOW() + $8::interval END)`,
      [
        uid("ptl"),
        customerId,
        row.type,
        row.status ?? "active",
        row.points,
        row.remaining === undefined ? (row.points > 0 ? row.points : null) : row.remaining,
        row.reason ?? null,
        row.expiresIn ?? null,
      ]
    )
  }
  await withTransaction(async (client) => {
    await client.query(`INSERT INTO interdispo_points_account (customer_id) VALUES ($1) ON CONFLICT DO NOTHING`, [
      customerId,
    ])
    await refreshPointsAccount(client, customerId)
  })
  return customerId
}

async function account(customerId: string) {
  const res = await db.query<{ active_balance: number; pending_balance: number }>(
    `SELECT active_balance, pending_balance FROM interdispo_points_account WHERE customer_id = $1`,
    [customerId]
  )
  return res.rows[0]
}

async function entries(customerId: string, type: string) {
  const res = await db.query<{ points: number; reason: string | null }>(
    `SELECT points, reason FROM interdispo_points_ledger WHERE customer_id = $1 AND entry_type = $2`,
    [customerId, type]
  )
  return res.rows
}

describe("Poin Dispo expiry", () => {
  test("expires only past-due points, once, even when two sweeps run together", async () => {
    const customerId = await seedMember([
      { type: "opening", points: 40, expiresIn: "-1 hour" },
      { type: "earn", points: 30, expiresIn: "60 days" },
    ])
    await Promise.all([expireDuePoints(), expireDuePoints()])
    await expireDuePoints()

    expect(await entries(customerId, "expire")).toEqual([{ points: -40, reason: "expired" }])
    expect((await account(customerId)).active_balance).toBe(30)
  })

  test("a clawback debt absorbs expiring points instead of expiring them twice", async () => {
    const customerId = await seedMember([
      { type: "opening", points: 40, expiresIn: "-1 hour" },
      { type: "clawback", points: -50, remaining: null },
    ])
    await expireDuePoints()

    expect(await entries(customerId, "expire")).toEqual([])
    const left = await db.query(`SELECT remaining FROM interdispo_points_ledger WHERE customer_id = $1 AND points > 0`, [
      customerId,
    ])
    expect(left.rows).toEqual([{ remaining: 0 }])
    expect((await account(customerId)).active_balance).toBe(-10)
  })
})

describe("Poin Dispo expiry reminders", () => {
  beforeEach(() => {
    enqueueEmail.mockClear()
    enqueueWa.mockClear()
    process.env.ENABLE_CUSTOMER_WA_NOTIF = "true"
    process.env.WA_PROVIDER = "mock"
  })

  const callsFor = (mock: jest.Mock, customerId: string) =>
    mock.mock.calls.filter((call) => (call as unknown as [{ orderId: string }])[0].orderId === customerId)

  test("queues one email and one WhatsApp per expiry date, never twice", async () => {
    const customerId = await seedMember(
      [
        { type: "opening", points: 60, expiresIn: "10 days" },
        { type: "earn", points: 25, expiresIn: "90 days" },
      ],
      { phone: "0812-3456-7890" }
    )
    await sendExpiryReminders(DAYTIME)
    await sendExpiryReminders(DAYTIME)

    const emails = callsFor(enqueueEmail, customerId)
    const was = callsFor(enqueueWa, customerId)
    expect(emails).toHaveLength(1)
    expect(was).toHaveLength(1)
    const email = (emails[0] as unknown as [{ sendInput: { subject: string; text: string } }])[0]
    expect(email.sendInput.subject).toContain("60")
    expect(email.sendInput.text).toContain("Rp 6.000")
    const wa = (was[0] as unknown as [{ recipientPhone: string }])[0]
    expect(wa.recipientPhone).toBe("6281234567890")

    const logs = await db.query(
      `SELECT channel, event_type, trigger_source FROM interdispo_notification_logs WHERE order_id = $1 ORDER BY channel`,
      [customerId]
    )
    expect(logs.rows).toEqual([
      { channel: "email", event_type: "points_expiring", trigger_source: "job" },
      { channel: "whatsapp", event_type: "points_expiring", trigger_source: "job" },
    ])
  })

  test("skips night hours, undeliverable addresses, and WhatsApp when member WA is off", async () => {
    const invalid = await seedMember([{ type: "opening", points: 60, expiresIn: "5 days" }], {
      email: `dihapus+${uid("x")}@anonim.invalid`,
    })
    const night = await seedMember([{ type: "opening", points: 60, expiresIn: "5 days" }], { phone: "081234567891" })

    const atNight = await sendExpiryReminders(NIGHT)
    expect(atNight.skippedOutsideHours).toBe(true)
    expect(callsFor(enqueueEmail, night)).toHaveLength(0)

    process.env.ENABLE_CUSTOMER_WA_NOTIF = "false"
    await sendExpiryReminders(DAYTIME)
    expect(callsFor(enqueueEmail, invalid)).toHaveLength(0)
    expect(callsFor(enqueueEmail, night)).toHaveLength(1)
    expect(callsFor(enqueueWa, night)).toHaveLength(0)
  })
})

describe("Poin Dispo erasure and reconciliation", () => {
  test("erasure forfeits the balance, voids pending points and clears admin reasons", async () => {
    const customerId = await seedMember([
      { type: "opening", points: 50, expiresIn: "100 days" },
      { type: "adjust", points: 20, expiresIn: "100 days", reason: "Kompensasi untuk Rina" },
      { type: "earn", status: "pending", points: 15, remaining: null },
    ])
    const forfeited = await withTransaction((client) => forfeitPointsForErasureInTx(client, [customerId]))

    expect(forfeited).toBe(70)
    expect(await account(customerId)).toEqual({ active_balance: 0, pending_balance: 0 })
    const adjusts = await entries(customerId, "adjust")
    expect(adjusts.map((row) => row.reason).sort()).toEqual(["erasure", null])
  })

  test("reconciliation reports a balance row that no longer matches the ledger", async () => {
    const customerId = await seedMember([{ type: "opening", points: 10, expiresIn: "100 days" }])
    expect((await reconcilePointsAccounts()).sampleCustomerIds).not.toContain(customerId)

    await db.query(`UPDATE interdispo_points_account SET active_balance = 999 WHERE customer_id = $1`, [customerId])
    const report = await reconcilePointsAccounts()
    expect(report.accountMismatches).toBeGreaterThanOrEqual(1)

    await withTransaction((client) => refreshPointsAccount(client, customerId))
  })
})

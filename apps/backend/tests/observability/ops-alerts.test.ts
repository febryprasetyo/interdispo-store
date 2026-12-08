import {
  checkNotifications,
  checkPayments,
  checkStock,
  checkWebhooks,
  collectOpsAlerts,
  readThresholds,
} from "../../src/lib/observability/ops-alerts"
import { dispatchOpsAlert } from "../../src/lib/observability/ops-alert-dispatch"

const mockSet = jest.fn()
jest.mock("../../src/lib/observability/health", () => ({
  getOpsRedis: () => ({ set: (...args: unknown[]) => mockSet(...args) }),
}))

const t = readThresholds()
const dbReturning = (row: Record<string, string>) => ({ query: jest.fn().mockResolvedValue({ rows: [row] }) })

describe("ops alert rules", () => {
  it("payment: critical at the deny/failure threshold, warning for many abandoned", async () => {
    await expect(checkPayments(dbReturning({ failed: "4", abandoned: "29", settled: "10" }) as never, t)).resolves.toEqual([])
    const alerts = await checkPayments(dbReturning({ failed: "5", abandoned: "30", settled: "1" }) as never, t)
    expect(alerts.map((a) => [a.key, a.severity])).toEqual([
      ["payment_failed", "critical"],
      ["payment_abandoned", "warning"],
    ])
  })

  it("webhooks: 5xx and rejections per provider", async () => {
    const count = jest.fn(async (provider: string, kind: string) =>
      provider === "midtrans" && kind === "error" ? 3 : provider === "biteship" && kind === "rejected" ? 10 : 0
    )
    const alerts = await checkWebhooks(t, count as never)
    expect(alerts.map((a) => a.key)).toEqual(["webhook_error_midtrans", "webhook_rejected_biteship"])
  })

  it("notifications: backlog and failures", async () => {
    const db = dbReturning({ stuck: "5", failed: "5" })
    const alerts = await checkNotifications(db as never, t)
    expect(alerts.map((a) => a.key)).toEqual(["notification_backlog", "notification_failed"])
    expect(db.query.mock.calls[0][1]).toEqual([15])
  })

  it("stock: any inconsistent row is critical", async () => {
    await expect(checkStock(dbReturning({ bad: "0" }) as never)).resolves.toEqual([])
    const [alert] = await checkStock(dbReturning({ bad: "2" }) as never)
    expect(alert).toMatchObject({ key: "stock_negative", severity: "critical" })
  })

  it("a failing rule is reported without hiding the others", async () => {
    const db = {
      query: jest.fn(async (sql: string) => {
        if (sql.includes("interdispo_payment_attempts")) throw new Error("relation missing")
        if (sql.includes("inventory_level")) return { rows: [{ bad: "1" }] }
        return { rows: [{ stuck: "0", failed: "0" }] }
      }),
    }
    const alerts = await collectOpsAlerts(db as never, t)
    expect(alerts.map((a) => a.key)).toEqual(expect.arrayContaining(["rule_failed_payments", "stock_negative"]))
  })

  it("alert text never includes customer data", async () => {
    const alerts = await checkPayments(dbReturning({ failed: "9", abandoned: "99", settled: "0" }) as never, t)
    for (const a of alerts) expect(`${a.title} ${a.detail}`).not.toMatch(/@|\+62|08\d{8}/)
  })
})

describe("alert dispatch", () => {
  beforeEach(() => {
    mockSet.mockReset()
    jest.spyOn(console, "error").mockImplementation(() => undefined)
    jest.spyOn(console, "warn").mockImplementation(() => undefined)
  })
  afterEach(() => jest.restoreAllMocks())

  it("suppresses repeats inside the cooldown and logs the first one", async () => {
    const alert = { key: "stock_negative", severity: "critical" as const, title: "T", detail: "D" }
    mockSet.mockResolvedValueOnce("OK").mockResolvedValueOnce(null)
    await expect(dispatchOpsAlert(alert)).resolves.toEqual([])
    await expect(dispatchOpsAlert(alert)).resolves.toBe("suppressed")
    expect(mockSet.mock.calls[0].slice(0, 1)).toEqual(["interdispo:ops:alert_sent:stock_negative"])
    expect(mockSet.mock.calls[0]).toEqual(expect.arrayContaining(["EX", 3600, "NX"]))
  })
})

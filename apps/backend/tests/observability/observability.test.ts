import {
  getRequestId,
  normalizeRequestId,
  runAsJob,
  runWithContext,
} from "../../src/lib/observability/request-context"
import { buildLogLine, structuredLoggingEnabled } from "../../src/lib/observability/structured-console"
import {
  classifyWebhookStatus,
  countWebhookFailures,
  webhookFailureKey,
  bucketOf,
} from "../../src/lib/observability/webhook-failures"
import { checkWorker, WORKER_STALE_AFTER_MS } from "../../src/lib/observability/health"
import { isReportableError, scrubEvent } from "../../src/lib/observability/error-tracking"
import { configuredChannels, formatAlertText } from "../../src/lib/observability/ops-alert-dispatch"

describe("request correlation (A9)", () => {
  it("keeps a well-formed upstream id and replaces anything else", () => {
    expect(normalizeRequestId("0b9f3c2e-1111-4222-8333-944455556666")).toBe("0b9f3c2e-1111-4222-8333-944455556666")
    expect(normalizeRequestId(["abcdefgh-123"])).toBe("abcdefgh-123")
    for (const bad of ["short", "has space here", "<script>alert(1)</script>", undefined, 42]) {
      expect(normalizeRequestId(bad)).toMatch(/^[0-9a-f-]{36}$/)
    }
  })

  it("carries the id through async work", async () => {
    const seen = await runWithContext({ requestId: "req-abcdefgh" }, async () => {
      await new Promise((r) => setTimeout(r, 1))
      return getRequestId()
    })
    expect(seen).toBe("req-abcdefgh")
    expect(getRequestId()).toBeUndefined()
  })

  it("gives jobs their own id unless one is handed over from the request", () => {
    expect(runAsJob("ops-alerts", () => getRequestId())).toMatch(/^job-/)
    expect(runAsJob("email", () => getRequestId(), "req-abcdefgh")).toBe("req-abcdefgh")
  })
})

describe("structured logs", () => {
  it("is JSON in production or when asked, text otherwise", () => {
    expect(structuredLoggingEnabled({ NODE_ENV: "production" } as NodeJS.ProcessEnv)).toBe(true)
    expect(structuredLoggingEnabled({ NODE_ENV: "development" } as NodeJS.ProcessEnv)).toBe(false)
    expect(structuredLoggingEnabled({ NODE_ENV: "production", LOG_FORMAT: "text" } as NodeJS.ProcessEnv)).toBe(false)
    expect(structuredLoggingEnabled({ LOG_FORMAT: "json" } as NodeJS.ProcessEnv)).toBe(true)
  })

  it("writes one JSON line with level, request id, job and stack", () => {
    const line = runAsJob("release-expired-orders", () =>
      buildLogLine("error", ["[x] failed for %s", "order_1", new Error("boom")], new Date("2026-12-08T00:00:00Z")), "req-abcdefgh")
    const entry = JSON.parse(line)
    expect(entry).toMatchObject({
      ts: "2026-12-08T00:00:00.000Z",
      level: "error",
      request_id: "req-abcdefgh",
      job: "release-expired-orders",
    })
    expect(entry.msg).toContain("[x] failed for order_1")
    expect(entry.msg).toContain("boom")
    expect(entry.stack).toContain("Error: boom")
  })
})

describe("webhook failure counting", () => {
  it("classifies only failures we answered", () => {
    expect(classifyWebhookStatus(200)).toBeNull()
    expect(classifyWebhookStatus(400)).toBeNull()
    expect(classifyWebhookStatus(401)).toBe("rejected")
    expect(classifyWebhookStatus(404)).toBe("rejected")
    expect(classifyWebhookStatus(500)).toBe("error")
  })

  it("sums the last three 5-minute buckets", async () => {
    const now = Date.UTC(2026, 11, 8, 10, 0, 0)
    const b = bucketOf(now)
    const store: Record<string, string> = {
      [webhookFailureKey("midtrans", "error", b)]: "2",
      [webhookFailureKey("midtrans", "error", b - 2)]: "1",
      [webhookFailureKey("midtrans", "error", b - 3)]: "9",
    }
    const redis = { mget: async (...keys: string[]) => keys.map((k) => store[k] ?? null) }
    await expect(countWebhookFailures("midtrans", "error", 3, now, redis)).resolves.toBe(3)
  })
})

describe("worker heartbeat", () => {
  const now = 1_000_000_000
  it("is ok within 5 minutes and fails after", async () => {
    await expect(checkWorker({ get: async () => String(now - 60_000) } as never, now)).resolves.toEqual({
      status: "ok",
      lastSeenSecondsAgo: 60,
    })
    await expect(
      checkWorker({ get: async () => String(now - WORKER_STALE_AFTER_MS - 1000) } as never, now)
    ).resolves.toMatchObject({ status: "fail" })
    await expect(checkWorker({ get: async () => null } as never, now)).resolves.toEqual({
      status: "fail",
      lastSeenSecondsAgo: null,
    })
  })
})

describe("error tracking", () => {
  it("reports server errors only", () => {
    expect(isReportableError(new Error("db down"))).toBe(true)
    expect(isReportableError({ type: "not_found", message: "x" })).toBe(false)
    expect(isReportableError({ type: "invalid_data", message: "x" })).toBe(false)
    expect(isReportableError({ status: 409 })).toBe(false)
    expect(isReportableError({ status: 503 })).toBe(true)
  })

  it("drops request data that can carry personal data or tokens", () => {
    const event = scrubEvent({
      request: {
        method: "GET",
        url: "https://api.example/store/interdispo/guest-orders/1001?token=secret",
        headers: { cookie: "a=b" },
        data: { phone: "0812" },
      },
      user: { email: "buyer@example.com" },
    })
    expect(event).toEqual({ request: { method: "GET", url: "https://api.example/store/interdispo/guest-orders/1001" } })
  })
})

describe("ops alert channels", () => {
  it("only lists fully configured channels", () => {
    expect(configuredChannels({} as NodeJS.ProcessEnv)).toEqual([])
    expect(
      configuredChannels({
        OPS_ALERT_TELEGRAM_BOT_TOKEN: "t",
        OPS_ALERT_TELEGRAM_CHAT_ID: "1",
        OPS_ALERT_EMAIL: "ops@example.com",
        OPS_ALERT_WA: "0812",
      } as NodeJS.ProcessEnv)
    ).toEqual(["telegram"])
  })

  it("tags the environment and severity", () => {
    expect(
      formatAlertText({ key: "k", severity: "critical", title: "T", detail: "D" }, "production")
    ).toBe("[Interdispo PRODUCTION] KRITIS: T\nD")
  })
})

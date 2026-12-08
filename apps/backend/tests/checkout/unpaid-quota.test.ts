import type { PoolClient } from "pg"
import {
  CheckoutError,
  assertUnpaidOrderQuota,
  extractClientIp,
  getMaxUnpaidOrdersPerCustomer,
} from "../../src/lib/checkout"

function makeFakeClient(counts: { customer: number; ip: number }) {
  const calls: Array<{ sql: string; params: unknown[] }> = []
  const client = {
    query: jest.fn(async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params })
      if (sql.includes("metadata->>'client_ip'")) {
        return { rows: [{ cnt: counts.ip }] }
      }
      return { rows: [{ cnt: counts.customer }] }
    }),
  } as unknown as PoolClient
  return { client, calls }
}

describe("DO-5 unpaid order quota helpers", () => {
  const prevQuota = process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER

  afterEach(() => {
    if (prevQuota === undefined) delete process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER
    else process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER = prevQuota
  })

  test("getMaxUnpaidOrdersPerCustomer defaults to 3, supports 0 to disable, and ignores invalid values", () => {
    delete process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER
    expect(getMaxUnpaidOrdersPerCustomer()).toBe(3)

    process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER = "5"
    expect(getMaxUnpaidOrdersPerCustomer()).toBe(5)

    process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER = "0"
    expect(getMaxUnpaidOrdersPerCustomer()).toBe(0)

    process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER = "abc"
    expect(getMaxUnpaidOrdersPerCustomer()).toBe(3)

    process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER = "-2"
    expect(getMaxUnpaidOrdersPerCustomer()).toBe(3)
  })

  test("extractClientIp prioritizes cf-connecting-ip, x-forwarded-for, x-real-ip, and strips ::ffff:", () => {
    expect(
      extractClientIp(
        {
          "cf-connecting-ip": "203.0.113.10",
          "x-forwarded-for": "198.51.100.1, 10.0.0.1",
        },
        "127.0.0.1"
      )
    ).toBe("203.0.113.10")

    expect(
      extractClientIp({ "x-forwarded-for": "::ffff:198.51.100.42, 10.0.0.2" })
    ).toBe("198.51.100.42")

    expect(extractClientIp({ "x-real-ip": "192.0.2.5" })).toBe("192.0.2.5")
    expect(extractClientIp({}, "::ffff:127.0.0.1")).toBe("127.0.0.1")
    expect(extractClientIp({ "x-forwarded-for": "unknown" })).toBeNull()
  })

  test("allows checkout when both customer and IP unpaid counts are below limit", async () => {
    delete process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER
    const { client, calls } = makeFakeClient({ customer: 2, ip: 2 })

    await expect(
      assertUnpaidOrderQuota(client, {
        phone: "081234567890",
        email: "Buyer@Example.com",
        customerId: "cus_1",
        clientIp: "203.0.113.1",
      })
    ).resolves.toBeUndefined()

    expect(calls).toHaveLength(2)
    expect(calls[0].params).toEqual(["081234567890", "buyer@example.com", "cus_1"])
    expect(calls[1].params).toEqual(["203.0.113.1"])
  })

  test("rejects with 429 TOO_MANY_UNPAID_ORDERS when customer identity hits limit", async () => {
    process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER = "3"
    const { client } = makeFakeClient({ customer: 3, ip: 0 })

    await expect(
      assertUnpaidOrderQuota(client, {
        phone: "081234567890",
        email: "buyer@example.com",
        clientIp: "203.0.113.1",
      })
    ).rejects.toMatchObject({
      status: 429,
      code: "TOO_MANY_UNPAID_ORDERS",
      details: { limit: 3, activeCustomerUnpaid: 3, activeIpUnpaid: 0 },
    } satisfies Partial<CheckoutError>)
  })

  test("rejects with 429 TOO_MANY_UNPAID_ORDERS when client IP hits limit", async () => {
    process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER = "3"
    const { client } = makeFakeClient({ customer: 0, ip: 3 })

    await expect(
      assertUnpaidOrderQuota(client, {
        phone: "081299999999",
        email: "new@example.com",
        clientIp: "203.0.113.99",
      })
    ).rejects.toMatchObject({
      status: 429,
      code: "TOO_MANY_UNPAID_ORDERS",
      details: { limit: 3, activeCustomerUnpaid: 0, activeIpUnpaid: 3 },
    } satisfies Partial<CheckoutError>)
  })

  test("skips DB queries entirely when quota is disabled via 0", async () => {
    process.env.MAX_UNPAID_ORDERS_PER_CUSTOMER = "0"
    const { client, calls } = makeFakeClient({ customer: 10, ip: 10 })

    await assertUnpaidOrderQuota(client, {
      phone: "081234567890",
      email: "buyer@example.com",
      clientIp: "203.0.113.1",
    })
    expect(calls).toHaveLength(0)
  })
})

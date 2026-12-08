const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({ getPgPool: () => ({ query: mockQuery }) }))

import { CHARGE_LEASE_SECONDS, withChargeLease } from "../../src/lib/payments/charge-lease"

const sqls = () => mockQuery.mock.calls.map(([sql]) => String(sql))

describe("withChargeLease", () => {
  beforeEach(() => mockQuery.mockReset())

  test("acquires, runs, then releases the lease", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ order_id: "ord_1" }] }).mockResolvedValue({ rows: [] })
    await expect(withChargeLease("ord_1", async () => "done")).resolves.toBe("done")
    expect(mockQuery.mock.calls[0][1]).toEqual(["ord_1", CHARGE_LEASE_SECONDS])
    expect(sqls()[0]).toMatch(/charge_lease_until IS NULL OR charge_lease_until < NOW\(\)/)
    expect(sqls()[1]).toContain("SET charge_lease_until = NULL")
  })

  test("releases the lease when the work throws", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ order_id: "ord_1" }] }).mockResolvedValue({ rows: [] })
    await expect(withChargeLease("ord_1", async () => Promise.reject(new Error("boom")))).rejects.toThrow("boom")
    expect(sqls()[1]).toContain("SET charge_lease_until = NULL")
  })

  test("rejects with 409 PAYMENT_IN_PROGRESS while another request holds the lease", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] })
    const work = jest.fn()
    await expect(withChargeLease("ord_1", work)).rejects.toMatchObject({ status: 409, code: "PAYMENT_IN_PROGRESS" })
    expect(work).not.toHaveBeenCalled()
    expect(mockQuery).toHaveBeenCalledTimes(1)
  })

  test("runs unguarded (with one warning) when migration 012 is not applied yet", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {})
    mockQuery.mockRejectedValue(Object.assign(new Error("column does not exist"), { code: "42703" }))
    await expect(withChargeLease("ord_1", async () => "ok")).resolves.toBe("ok")
    await expect(withChargeLease("ord_2", async () => "ok")).resolves.toBe("ok")
    expect(warn).toHaveBeenCalledTimes(1)
    expect(mockQuery).toHaveBeenCalledTimes(2) // no release attempted without a lease
    warn.mockRestore()
  })

  test("propagates other database errors", async () => {
    mockQuery.mockRejectedValue(Object.assign(new Error("connection lost"), { code: "57P01" }))
    await expect(withChargeLease("ord_1", async () => "ok")).rejects.toThrow("connection lost")
  })
})

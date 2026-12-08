import {
  anonymizeCustomer,
  erasedEmailFor,
  ORDER_METADATA_PII_KEYS,
} from "../../src/lib/compliance/anonymize-customer"

const mockDeleteMedia = jest.fn()
jest.mock("../../src/lib/returns/video-storage", () => ({
  deleteStoredReturnMedia: (...args: unknown[]) => mockDeleteMedia(...args),
}))

type Responder = (sql: string, params: unknown[]) => { rows?: unknown[]; rowCount?: number } | undefined

function fakePool(respond: Responder) {
  const calls: Array<{ sql: string; params: unknown[] }> = []
  const client = {
    query: jest.fn(async (sql: string, params: unknown[] = []) => {
      calls.push({ sql, params })
      const out = respond(sql, params) ?? {}
      return { rows: out.rows ?? [], rowCount: out.rowCount ?? (out.rows ? out.rows.length : 1) }
    }),
    release: jest.fn(),
  }
  return { pool: { connect: jest.fn(async () => client) }, client, calls }
}

const baseInput = {
  customerId: "cus_1",
  confirmEmail: "Budi@Example.com",
  reason: "Tiket DSR-001 via WhatsApp",
  actorUserId: "user_1",
  actorEmail: "admin@interdispo.test",
  ipAddress: "10.0.0.1",
}

function happyResponder(overrides: Partial<Record<string, unknown[]>> = {}): Responder {
  return (sql) => {
    if (sql.includes("FROM customer WHERE id = $1 FOR UPDATE")) {
      return { rows: overrides.customer ?? [{ id: "cus_1", email: "budi@example.com", metadata: null, deleted_at: null }] }
    }
    if (sql.includes("SELECT id FROM customer")) return { rows: [{ id: "cus_1" }, { id: "cus_guest" }] }
    if (sql.includes(`SELECT id FROM "order"`)) return { rows: [{ id: "order_1" }] }
    if (sql.includes("SELECT display_id::text")) return { rows: overrides.openOrders ?? [] }
    if (sql.includes("status IN ('pending_review', 'approved')")) return { rows: overrides.openClaims ?? [] }
    if (sql.includes("SELECT unboxing_video_url")) {
      return { rows: [{ unboxing_video_url: "https://s3/bucket/returns/a.mp4", photo_urls: ["https://s3/bucket/returns/b.jpg"] }] }
    }
    if (sql.includes("SELECT ai.id FROM auth_identity")) return { rows: [{ id: "authid_1" }] }
    return undefined
  }
}

beforeEach(() => {
  mockDeleteMedia.mockReset().mockResolvedValue({ deleted: 2, skipped: 0, failed: 0 })
})

describe("anonymizeCustomer (UU PDP erasure)", () => {
  it("blanks every personal field in one transaction and logs the request", async () => {
    const { pool, client, calls } = fakePool(happyResponder())
    const result = await anonymizeCustomer(baseInput, pool as never)
    const sqls = calls.map((c) => c.sql)

    expect(sqls[0]).toBe("BEGIN")
    expect(sqls[sqls.length - 1]).toBe("COMMIT")
    expect(client.release).toHaveBeenCalled()

    const find = (fragment: string) => {
      const call = calls.find((c) => c.sql.includes(fragment))
      if (!call) throw new Error(`no query containing: ${fragment}`)
      return call
    }

    // Every customer row sharing the email is in scope.
    const customerUpdate = find("UPDATE customer\n")
    expect(customerUpdate.params[0]).toEqual(["cus_1", "cus_guest"])
    expect(customerUpdate.sql).toMatch(/phone = NULL, company_name = NULL/)
    expect(customerUpdate.params).toContain(erasedEmailFor("cus_1"))

    const orderUpdate = find(`UPDATE "order"`)
    expect(orderUpdate.params[2]).toEqual([...ORDER_METADATA_PII_KEYS])
    expect(ORDER_METADATA_PII_KEYS).toEqual(
      expect.arrayContaining(["customer_name", "customer_phone", "street_address", "shipping_summary", "client_ip"])
    )

    for (const table of ["order_address", "fulfillment_address", "cart_address", "customer_address"]) {
      expect(find(`UPDATE ${table} SET`).sql).toMatch(/address_1 = NULL, address_2 = NULL, phone = NULL/)
    }
    expect(find("UPDATE interdispo_order_meta").params).toContain("[dihapus]")
    expect(find("UPDATE interdispo_notification_logs").sql).toMatch(/recipient_email = NULL, recipient_phone = NULL/)
    expect(find("UPDATE interdispo_return_claims").sql).toMatch(/unboxing_video_url = '', photo_urls = '\[\]'/)
    expect(find("UPDATE interdispo_shipments").params[1]).not.toContain("recipientName")
    expect(find("DELETE FROM provider_identity").params[0]).toEqual(["authid_1"])
    expect(find("DELETE FROM auth_identity").params[0]).toEqual(["authid_1"])
    expect(find("DELETE FROM interdispo_password_reset_tokens").params[0]).toEqual(["cus_1", "cus_guest"])

    const log = find("INSERT INTO interdispo_privacy_erasure_log")
    expect(log.params.slice(1, 5)).toEqual(["cus_1", "user_1", "admin@interdispo.test", "Tiket DSR-001 via WhatsApp"])
    expect(JSON.stringify(log.params)).not.toContain("budi@example.com")

    // Media is deleted only after the commit.
    expect(mockDeleteMedia).toHaveBeenCalledWith(["https://s3/bucket/returns/a.mp4", "https://s3/bucket/returns/b.jpg"])
    expect(result.media.deleted).toBe(2)
    expect(result.counts).toHaveProperty("orders")
  })

  it("refuses while an order is still open, and changes nothing", async () => {
    const { pool, calls } = fakePool(happyResponder({ openOrders: [{ display_id: "1042" }] }))
    await expect(anonymizeCustomer(baseInput, pool as never)).rejects.toMatchObject({
      status: 409,
      code: "CUSTOMER_HAS_OPEN_ORDERS",
    })
    expect(calls.some((c) => c.sql.startsWith("UPDATE"))).toBe(false)
    expect(calls[calls.length - 1].sql).toBe("ROLLBACK")
    expect(mockDeleteMedia).not.toHaveBeenCalled()
  })

  it("refuses while a return claim is being processed", async () => {
    const { pool } = fakePool(happyResponder({ openClaims: [{ display_id: "1042" }] }))
    await expect(anonymizeCustomer(baseInput, pool as never)).rejects.toMatchObject({
      status: 409,
      code: "CUSTOMER_HAS_OPEN_RETURNS",
    })
  })

  it("requires the typed email to match", async () => {
    const { pool } = fakePool(happyResponder())
    await expect(
      anonymizeCustomer({ ...baseInput, confirmEmail: "other@example.com" }, pool as never)
    ).rejects.toMatchObject({ status: 400, code: "ERASURE_EMAIL_MISMATCH" })
  })

  it("requires a reason before touching the database", async () => {
    const { pool } = fakePool(happyResponder())
    await expect(anonymizeCustomer({ ...baseInput, reason: " " }, pool as never)).rejects.toMatchObject({
      status: 400,
      code: "ERASURE_REASON_REQUIRED",
    })
    expect(pool.connect).not.toHaveBeenCalled()
  })

  it("reports a customer that was already erased", async () => {
    const { pool } = fakePool(
      happyResponder({ customer: [{ id: "cus_1", email: "x", metadata: { erased_at: "2026-12-01" }, deleted_at: new Date() }] })
    )
    await expect(anonymizeCustomer(baseInput, pool as never)).rejects.toMatchObject({
      status: 409,
      code: "CUSTOMER_ALREADY_ERASED",
    })
  })
})

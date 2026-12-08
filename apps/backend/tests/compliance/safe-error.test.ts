import { safeError } from "../../src/lib/safe-error"

describe("safeError (no personal data in logs)", () => {
  it("drops the Postgres row echo but keeps what is needed to debug", () => {
    const pgError = Object.assign(new Error('duplicate key value violates unique constraint "customer_email_key"'), {
      code: "23505",
      constraint: "customer_email_key",
      table: "customer",
      detail: "Key (email)=(budi.santoso@example.com) already exists.",
      where: "SQL statement",
      parameters: ["Budi Santoso", "081234567890", "Jl. Melati No. 5"],
    })
    const logged = JSON.stringify(safeError(pgError))
    expect(logged).not.toMatch(/budi|081234567890|Melati/i)
    expect(safeError(pgError)).toMatchObject({ code: "23505", constraint: "customer_email_key", table: "customer" })
  })

  it("drops request and response bodies attached by HTTP clients", () => {
    const httpError = Object.assign(new Error("Request failed with status code 400"), {
      status: 400,
      config: { data: '{"customer_details":{"phone":"081234567890"}}' },
      response: { data: { customer: "Budi Santoso" } },
    })
    const logged = safeError(httpError)
    expect(JSON.stringify(logged)).not.toMatch(/081234567890|Budi/)
    expect(logged).toMatchObject({ status: 400, message: "Request failed with status code 400" })
  })

  it("handles non-Error values and trims long messages", () => {
    expect(safeError("boom")).toEqual({ message: "boom" })
    expect(safeError(undefined)).toEqual({ message: "undefined" })
    expect(safeError(new Error("x".repeat(2000))).message).toHaveLength(500)
  })
})

import { redactPreview, redactUrlSecrets } from "../../src/lib/compliance/redact"

describe("redactPreview (no working magic links in notification logs)", () => {
  it("removes the token but keeps the rest of the link", () => {
    const url = "https://interdispo.id/lacak-pesanan?order=IDP-20261208-227C&token=eyJhbGciOi.abc-def_123"
    expect(redactUrlSecrets(url)).toBe("https://interdispo.id/lacak-pesanan?order=IDP-20261208-227C&token=[redacted]")
    expect(redactPreview({ displayId: "IDP-1", magicLinkUrl: url, count: 2 })).toEqual({
      displayId: "IDP-1",
      magicLinkUrl: "https://interdispo.id/lacak-pesanan?order=IDP-20261208-227C&token=[redacted]",
      count: 2,
    })
  })

  it("leaves text without credentials alone", () => {
    expect(redactUrlSecrets("Pesanan IDP-1 telah dibayar")).toBe("Pesanan IDP-1 telah dibayar")
    expect(redactUrlSecrets("https://x.id/p?tokenize=1")).toBe("https://x.id/p?tokenize=1")
  })
})

const mockQuery = jest.fn()
const mockRelease = jest.fn()
const mockClientQuery = jest.fn()
const mockConnect = jest.fn(async () => ({ query: mockClientQuery, release: mockRelease }))

jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({ query: mockQuery, connect: mockConnect }),
}))

const mockSendEmail = jest.fn()
jest.mock("../../src/lib/notifications/providers/resend", () => ({
  ResendEmailProvider: jest.fn().mockImplementation(() => ({
    provider: "resend",
    sendEmail: (...args: unknown[]) => mockSendEmail(...args),
  })),
}))

const mockSendWhatsApp = jest.fn()
jest.mock("../../src/lib/notifications", () => {
  const actual = jest.requireActual("../../src/lib/notifications")
  return {
    ...actual,
    getWhatsAppProvider: () => ({
      provider: "mock",
      sendMessage: (...args: unknown[]) => mockSendWhatsApp(...args),
    }),
  }
})

const mockListCustomerAddresses = jest.fn()
jest.mock("../../src/lib/account/address-service", () => ({
  listCustomerAddresses: (...args: unknown[]) => mockListCustomerAddresses(...args),
}))

const mockEnsureEarnForOrder = jest.fn(async () => ({ created: true, points: 1 }))
jest.mock("../../src/lib/loyalty", () => ({
  ensureEarnForOrder: (...args: unknown[]) => mockEnsureEarnForOrder(...(args as [])),
}))

const mockListCustomerOrders = jest.fn()
jest.mock("../../src/lib/account/orders-service", () => ({
  listCustomerOrders: (...args: unknown[]) => mockListCustomerOrders(...args),
}))

import crypto from "crypto"
import type { MedusaRequest } from "@medusajs/framework/http"
import { kdf as scryptKdf, verify as scryptVerify } from "scrypt-kdf"
import {
  authenticateCustomerByIdentity,
  changeCustomerPassword,
  claimGuestOrdersForCustomer,
  confirmPasswordReset,
  hashEmailpassPassword,
  hashResetToken,
  listCustomerReturnClaims,
  requestPasswordReset,
  requireActiveCustomerAuth,
  sendCustomerWelcomeNotifications,
  updateCustomerProfile,
  verifyMedusaJwt,
} from "../../src/lib/account"

function signJwt(payload: Record<string, unknown>): string {
  const secret = process.env.JWT_SECRET || "supersecret-jwt-key-dev-only"
  const headerB64 = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url")
  const sig = crypto.createHmac("sha256", secret).update(`${headerB64}.${payloadB64}`).digest("base64url")
  return `${headerB64}.${payloadB64}.${sig}`
}

function makeIdentityRow(overrides: Record<string, unknown> = {}) {
  return {
    customer_id: "cus_01",
    email: "dokter@klinik.id",
    metadata: { account_status: "active" },
    auth_identity_id: "authid_01",
    provider_identity_id: "provid_01",
    provider_metadata: {},
    ...overrides,
  }
}

function makeCustomerRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "cus_01",
    email: "dokter@klinik.id",
    first_name: "Dr.",
    last_name: "Siti",
    phone: "081234567890",
    company_name: null,
    has_account: true,
    metadata: { account_status: "active" },
    created_at: new Date("2026-12-01T00:00:00Z"),
    ...overrides,
  }
}

describe("Fase 2: Backend Auth Identity, Guest Claiming, Password Reset & Account Guards", () => {
  let cachedPasswordHash = ""

  beforeAll(async () => {
    cachedPasswordHash = (await scryptKdf("Rahasia123!", { logN: 15, r: 8, p: 1 })).toString("base64")
  })

  beforeEach(() => {
    mockQuery.mockReset()
    mockClientQuery.mockReset()
    mockRelease.mockReset()
    mockConnect.mockClear()
    mockSendEmail.mockReset().mockResolvedValue({ provider: "resend", messageId: "msg_1" })
    mockSendWhatsApp.mockReset().mockResolvedValue({ provider: "mock", messageId: "wa_1" })
    mockListCustomerAddresses.mockReset().mockResolvedValue([])
    mockListCustomerOrders.mockReset().mockResolvedValue([])
  })

  test("hashEmailpassPassword uses scrypt-kdf { logN: 15, r: 8, p: 1 } compatible with verify", async () => {
    const hash = await hashEmailpassPassword("Klinik2026!")
    expect(await scryptVerify(Buffer.from(hash, "base64"), "Klinik2026!")).toBe(true)
  })

  test("authenticateCustomerByIdentity supports Email login and returns verifiable HS256 JWT + profile", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [makeIdentityRow({ provider_metadata: { password: cachedPasswordHash } })] })
      .mockResolvedValueOnce({ rows: [makeCustomerRow()] })

    const res = await authenticateCustomerByIdentity({ identity: "  DOKTER@Klinik.id ", password: "Rahasia123!" })
    expect(res.profile.id).toBe("cus_01")
    expect(res.profile.account_status).toBe("active")
    const decoded = verifyMedusaJwt(res.token)
    expect(decoded?.actor_id).toBe("cus_01")
    expect(decoded?.actor_type).toBe("customer")
  })

  test("authenticateCustomerByIdentity normalizes Indonesian WhatsApp formats (08, +628, 628, 8)", async () => {
    for (const waFormat of ["081234567890", "+6281234567890", "6281234567890", "81234567890"]) {
      mockQuery
        .mockResolvedValueOnce({
          rows: [makeIdentityRow({ customer_id: "cus_wa", metadata: null, provider_metadata: { password: cachedPasswordHash } })],
        })
        .mockResolvedValueOnce({ rows: [makeCustomerRow({ id: "cus_wa", phone: "+6281234567890", metadata: null })] })

      const res = await authenticateCustomerByIdentity({ identity: waFormat, password: "Rahasia123!" })
      expect(res.profile.id).toBe("cus_wa")
      expect(mockQuery.mock.calls[mockQuery.mock.calls.length - 2][1]).toEqual([
        ["6281234567890", "081234567890", "81234567890"],
      ])
    }
  })

  test("authenticateCustomerByIdentity rejects wrong password (401) and suspended account (403)", async () => {
    const suspendedRow = makeIdentityRow({
      customer_id: "cus_susp",
      metadata: { account_status: "suspended" },
      provider_metadata: { password: cachedPasswordHash },
    })
    mockQuery.mockResolvedValueOnce({ rows: [suspendedRow] })
    await expect(
      authenticateCustomerByIdentity({ identity: "susp@klinik.id", password: "WrongPassword" })
    ).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" })

    mockQuery.mockResolvedValueOnce({ rows: [suspendedRow] })
    await expect(
      authenticateCustomerByIdentity({ identity: "susp@klinik.id", password: "Rahasia123!" })
    ).rejects.toMatchObject({ status: 403, code: "ACCOUNT_SUSPENDED" })
  })

  test("requireActiveCustomerAuth rejects suspended accounts with 403 ACCOUNT_SUSPENDED", async () => {
    const token = signJwt({ actor_id: "cus_01", actor_type: "customer", exp: Math.floor(Date.now() / 1000) + 3600 })
    const req = { headers: { authorization: `Bearer ${token}` } } as unknown as MedusaRequest

    mockQuery.mockResolvedValueOnce({ rows: [{ id: "cus_01", metadata: { account_status: "suspended" } }] })
    await expect(requireActiveCustomerAuth(req)).rejects.toMatchObject({ status: 403, code: "ACCOUNT_SUSPENDED" })

    mockQuery.mockResolvedValueOnce({ rows: [{ id: "cus_01", metadata: { account_status: "active" } }] })
    await expect(requireActiveCustomerAuth(req)).resolves.toBe("cus_01")
  })

  test("claimGuestOrdersForCustomer migrates orders, addresses, return claims & soft-deletes guests", async () => {
    mockClientQuery
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: "cus_new", email: "buyer@klinik.id", metadata: {} }] })
      .mockResolvedValueOnce({ rows: [{ id: "cus_guest_1" }, { id: "cus_guest_2" }] }) // FOR UPDATE
      .mockResolvedValueOnce({ rowCount: 3, rows: [{ id: "ord_1" }, { id: "ord_2" }, { id: "ord_3" }] })
      .mockResolvedValueOnce({ rowCount: 3 }) // order_address
      .mockResolvedValueOnce({ rowCount: 1 }) // interdispo_return_claims
      .mockResolvedValueOnce({ rowCount: 2 }) // soft-delete guest
      .mockResolvedValueOnce({ rowCount: 1 }) // update target metadata
      .mockResolvedValueOnce({}) // COMMIT

    const result = await claimGuestOrdersForCustomer("cus_new", "BUYER@klinik.id")
    expect(result).toEqual({ claimedOrdersCount: 3 })
    expect(mockClientQuery.mock.calls[0][0]).toBe("BEGIN")
    expect(mockClientQuery.mock.calls[8][0]).toBe("COMMIT")
    expect(mockRelease).toHaveBeenCalledTimes(1)
    // Poin Dispo: every claimed order is offered to the points ledger after the commit.
    expect(mockEnsureEarnForOrder.mock.calls.map((c) => (c as unknown[])[0])).toEqual(["ord_1", "ord_2", "ord_3"])
  })

  test("updateCustomerProfile syncs email to provider_identity atomically and rejects 409 conflicts", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [makeCustomerRow({ email: "old@klinik.id" })] })
    mockClientQuery
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: "cus_other" }] })
      .mockResolvedValueOnce({})

    await expect(updateCustomerProfile("cus_01", { email: "taken@klinik.id" })).rejects.toMatchObject({
      status: 409,
      code: "EMAIL_ALREADY_USED",
    })

    mockQuery
      .mockResolvedValueOnce({ rows: [makeCustomerRow({ email: "old@klinik.id" })] })
      .mockResolvedValueOnce({ rows: [makeCustomerRow({ email: "new@klinik.id" })] })
    mockClientQuery
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rowCount: 1 })
      .mockResolvedValueOnce({ rowCount: 1 })
      .mockResolvedValueOnce({})

    const updated = await updateCustomerProfile("cus_01", { email: "NEW@klinik.id" })
    expect(updated.email).toBe("new@klinik.id")
    expect(updated.account_status).toBe("active")
    expect(String(mockClientQuery.mock.calls[7][0])).toContain("UPDATE provider_identity")
  })

  test("changeCustomerPassword verifies current password and writes scrypt-kdf hash", async () => {
    const idRow = makeIdentityRow({ provider_metadata: { password: cachedPasswordHash } })
    mockQuery.mockResolvedValueOnce({ rows: [idRow] })

    await expect(
      changeCustomerPassword({ customerId: "cus_01", currentPassword: "Salah", newPassword: "BaruPassword1" })
    ).rejects.toMatchObject({ status: 400, code: "INVALID_CURRENT_PASSWORD" })

    mockQuery.mockResolvedValueOnce({ rows: [idRow] }).mockResolvedValueOnce({ rowCount: 1 })
    await changeCustomerPassword({ customerId: "cus_01", currentPassword: "Rahasia123!", newPassword: "BaruPassword1" })

    const savedHash = mockQuery.mock.calls[2][1][1] as string
    expect(await scryptVerify(Buffer.from(savedHash, "base64"), "BaruPassword1")).toBe(true)
  })

  test("requestPasswordReset enforces anti-enumeration for customer and strict errors for admin", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] })
    await expect(requestPasswordReset({ email: "unknown@klinik.id", requestedBy: "customer" })).resolves.toEqual({
      sent: true,
      email: "unknown@klinik.id",
    })

    mockQuery.mockResolvedValueOnce({ rows: [] })
    await expect(requestPasswordReset({ email: "unknown@klinik.id", requestedBy: "admin" })).rejects.toMatchObject({
      status: 404,
      code: "CUSTOMER_NOT_FOUND",
    })

    mockQuery.mockResolvedValueOnce({ rows: [makeCustomerRow({ id: "cus_guest", has_account: false })] })
    await expect(requestPasswordReset({ email: "guest@klinik.id", requestedBy: "admin" })).rejects.toMatchObject({
      status: 400,
      code: "GUEST_NO_ACCOUNT",
    })

    mockQuery
      .mockResolvedValueOnce({ rows: [makeCustomerRow({ id: "cus_member", email: "member@klinik.id" })] })
      .mockResolvedValueOnce({ rowCount: 0 })
      .mockResolvedValueOnce({ rowCount: 1 })
    mockSendEmail.mockRejectedValueOnce(new Error("Resend down"))

    await expect(
      requestPasswordReset({
        email: "member@klinik.id",
        requestedBy: "admin",
        storefrontOrigin: "https://store.interdispo.id",
      })
    ).rejects.toMatchObject({ status: 502, code: "EMAIL_SEND_FAILED" })

    const storedTokenHash = mockQuery.mock.calls[5][1][2] as string
    const sentHtml = mockSendEmail.mock.calls[0][0].html as string
    const match = sentHtml.match(/token=([a-f0-9]{64})/)
    expect(match).not.toBeNull()
    expect(hashResetToken(match![1])).toBe(storedTokenHash)
    expect(sentHtml).not.toContain(storedTokenHash)
  })

  test("confirmPasswordReset rejects expired/used tokens and consumes valid token once", async () => {
    mockClientQuery
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: "pwdrst_1", customer_id: "cus_01", expires_at: new Date(Date.now() - 60_000), used_at: null }] })
      .mockResolvedValueOnce({})
    await expect(confirmPasswordReset({ token: "expired_raw", newPassword: "NewPassword1" })).rejects.toMatchObject({
      status: 400,
      code: "INVALID_OR_EXPIRED_TOKEN",
    })

    mockClientQuery
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: "pwdrst_2", customer_id: "cus_01", expires_at: new Date(Date.now() + 600_000), used_at: new Date() }] })
      .mockResolvedValueOnce({})
    await expect(confirmPasswordReset({ token: "used_raw", newPassword: "NewPassword1" })).rejects.toMatchObject({
      status: 400,
      code: "INVALID_OR_EXPIRED_TOKEN",
    })

    mockClientQuery
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: "pwdrst_3", customer_id: "cus_01", expires_at: new Date(Date.now() + 600_000), used_at: null }] })
      .mockResolvedValueOnce({ rows: [makeIdentityRow({ provider_metadata: { password: cachedPasswordHash } })] })
      .mockResolvedValueOnce({ rowCount: 1 })
      .mockResolvedValueOnce({ rowCount: 1 })
      .mockResolvedValueOnce({})

    await confirmPasswordReset({ token: "valid_raw", newPassword: "ResetPassword99" })
    const updatedHash = mockClientQuery.mock.calls[9][1][1] as string
    expect(await scryptVerify(Buffer.from(updatedHash, "base64"), "ResetPassword99")).toBe(true)
  })

  test("listCustomerReturnClaims returns claims and eligible delivered orders", async () => {
    const deliveredAt = new Date(Date.now() - 10 * 3600 * 1000).toISOString()
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: "ret_1",
          order_id: "ord_claimed",
          display_id: "IDP-001",
          customer_id: "cus_01",
          customer_name: "Andi",
          customer_contact: "081234567890",
          reason: "Rusak",
          description: "Kemasan penyok",
          unboxing_video_url: "https://cdn.example.com/v.mp4",
          photo_urls: [],
          items: [{ sku: "SKU-1", title: "Masker Medis", quantity: 1, unit_price: 50000 }],
          refund_amount: 50000,
          status: "pending_review",
          reviewer_email: null,
          review_note: null,
          reviewed_at: null,
          created_at: new Date("2026-12-07T00:00:00Z"),
          updated_at: new Date("2026-12-07T00:00:00Z"),
        },
      ],
    })
    mockListCustomerOrders.mockResolvedValueOnce([
      {
        orderId: "ord_claimed",
        displayId: "IDP-001",
        returnEligible: true,
        deliveredAt,
        returnClaimWindowHours: 72,
        items: [{ sku: "SKU-1", title: "Masker Medis", quantity: 1 }],
      },
      {
        orderId: "ord_eligible",
        displayId: "IDP-002",
        returnEligible: true,
        deliveredAt,
        returnClaimWindowHours: 72,
        items: [{ sku: "SKU-2", title: "Sarung Tangan Nitril", quantity: 2 }],
      },
    ])

    const res = await listCustomerReturnClaims("cus_01")
    expect(res.claims).toHaveLength(1)
    expect(res.eligible_orders).toHaveLength(1)
    expect(res.eligible_orders[0].display_id).toBe("IDP-002")
  })

  test("sendCustomerWelcomeNotifications is non-blocking even if email and WA fail", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => undefined)
    mockSendEmail.mockRejectedValueOnce(new Error("SMTP error"))
    mockSendWhatsApp.mockRejectedValueOnce(new Error("WA error"))

    await expect(
      sendCustomerWelcomeNotifications({
        customerId: "cus_01",
        email: "new@klinik.id",
        firstName: "Sari",
        phone: "081234567890",
        claimedOrdersCount: 2,
      })
    ).resolves.toBeUndefined()

    expect(warnSpy).toHaveBeenCalledTimes(2)
    warnSpy.mockRestore()
  })
})

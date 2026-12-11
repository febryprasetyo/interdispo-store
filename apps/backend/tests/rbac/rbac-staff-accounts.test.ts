const mockPoolQuery = jest.fn()
const mockClientQuery = jest.fn()
const mockRelease = jest.fn()
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockPoolQuery,
    connect: async () => ({ query: mockClientQuery, release: mockRelease }),
  }),
}))
jest.mock("../../src/lib/rbac-role-loader", () => ({ ensureRoleRegistry: jest.fn(async () => undefined) }))
jest.mock("../../src/lib/account/auth-identity-service", () => ({
  hashEmailpassPassword: jest.fn(async (p: string) => `hash:${p}`),
  verifyEmailpassPassword: jest.fn(async (hash: string | null, p: string) => hash === `hash:${p}`),
}))
jest.mock("../../src/lib/rbac-account/email", () => ({ sendStaffActivationEmail: jest.fn() }))
jest.mock("../../src/lib/rbac-account/repository", () => ({
  findUserById: jest.fn(),
  findUserByEmail: jest.fn(),
  updateUserMetadata: jest.fn(),
  findUserPasswordIdentity: jest.fn(),
  emailpassIdentityExists: jest.fn(),
  updatePasswordHash: jest.fn(),
  revokeUserTokens: jest.fn(),
  issueAccountToken: jest.fn(),
  findAccountToken: jest.fn(),
  isTokenUsable: jest.fn(),
  insertAccountAuditLog: jest.fn(),
}))
jest.mock("../../src/lib/rbac-store", () => {
  const actual = jest.requireActual("../../src/lib/rbac-store")
  return { ...actual, invalidateUserAccessCache: jest.fn(), getUserEffectiveAccess: jest.fn() }
})

import * as repo from "../../src/lib/rbac-account/repository"
import { sendStaffActivationEmail } from "../../src/lib/rbac-account/email"
import { getUserEffectiveAccess } from "../../src/lib/rbac-store"
import {
  createStaffAccount,
  normalizeName,
  readReason,
  resetStaffPassword,
  setStaffAccountStatus,
} from "../../src/lib/rbac-account/staff-account-service"
import { deleteStaffAccount, updateStaffProfile } from "../../src/lib/rbac-account/staff-profile-service"
import {
  activateStaffAccount,
  changeOwnPassword,
  inspectActivationToken,
} from "../../src/lib/rbac-account/activation-service"
import {
  adminAccountStatusGate,
  adminLoginStatusGate,
  getRequestIp,
  resolveAdminOrigin,
  resolveStaffActor,
  sendAccountError,
} from "../../src/lib/rbac-account/http"
import { RbacStoreError } from "../../src/lib/rbac-store"

const r = repo as jest.Mocked<typeof repo>
const sendEmail = sendStaffActivationEmail as jest.Mock

const superActor = { userId: "usr_admin", email: "boss@interdispo.co.id", isSuperAdmin: true, ipAddress: "1.1.1.1" }
const csActor = { ...superActor, userId: "usr_cs", isSuperAdmin: false }

function userRow(id: string, opts: { role?: string; status?: string; extra?: Record<string, unknown> } = {}) {
  return {
    id,
    email: `${id}@interdispo.co.id`,
    first_name: "Siti",
    last_name: null as string | null,
    metadata: {
      interdispo_access: { version: 1, role: opts.role ?? "admin_cs", overrides: {} },
      ...(opts.status ? { interdispo_account: { status: opts.status, ...(opts.extra ?? {}) } } : {}),
    },
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  }
}

function makeRes() {
  const res = {
    statusCode: 0,
    body: undefined as any,
    status: jest.fn((code: number) => {
      res.statusCode = code
      return res
    }),
    json: jest.fn((b: unknown) => {
      res.body = b
      return res
    }),
  }
  return res
}

const modules = () => ({
  userModule: { createUsers: jest.fn(async () => ({ id: "usr_new" })), deleteUsers: jest.fn(async () => undefined) },
  authModule: { createAuthIdentities: jest.fn(async () => ({})), deleteAuthIdentities: jest.fn(async () => undefined) },
})

beforeEach(() => {
  jest.clearAllMocks()
  mockPoolQuery.mockReset().mockResolvedValue({ rows: [] })
  mockClientQuery.mockReset().mockResolvedValue({ rows: [] })
  r.issueAccountToken.mockResolvedValue({ rawToken: "tok_raw", expiresAt: new Date("2026-12-14T00:00:00Z") })
  r.updateUserMetadata.mockImplementation(async (_db, id, metadata) => ({ ...userRow(id), metadata }) as any)
  jest.spyOn(console, "warn").mockImplementation(() => undefined)
  jest.spyOn(console, "error").mockImplementation(() => undefined)
})

afterEach(() => jest.restoreAllMocks())

describe("input helpers", () => {
  test("normalizeName and readReason", () => {
    expect(normalizeName("  Budi ", "Nama", true)).toBe("Budi")
    expect(normalizeName("", "Nama", false)).toBeNull()
    expect(() => normalizeName("", "Nama", true)).toThrow(/wajib/)
    expect(() => normalizeName("x".repeat(81), "Nama", false)).toThrow(/maksimal/)
    expect(readReason(" resign dari kantor ")).toBe("resign dari kantor")
    expect(() => readReason("no")).toThrow(/minimal 5/)
  })
})

describe("createStaffAccount", () => {
  const base = { adminOrigin: "https://api.interdispo.co.id/", email: " Baru@Interdispo.co.id ", firstName: "Baru", lastName: "", role: "admin_cs" }

  test("creates user, identity, token, audit log and emails the link", async () => {
    r.findUserByEmail.mockResolvedValue(null)
    r.emailpassIdentityExists.mockResolvedValue(false)
    r.findUserById.mockResolvedValue(userRow("usr_new", { status: "pending_activation" }) as any)
    const m = modules()
    const result = await createStaffAccount({ actor: superActor, ...m, ...base } as any)
    expect(m.userModule.createUsers).toHaveBeenCalledWith(expect.objectContaining({ email: "baru@interdispo.co.id" }))
    expect(result.activation_url).toBe("https://api.interdispo.co.id/app/login?aktivasi=tok_raw")
    expect(result.email_sent).toBe(true)
    expect(r.insertAccountAuditLog).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ eventType: "account_created" }))
  })

  test("reports email failure without failing the creation", async () => {
    r.findUserByEmail.mockResolvedValue(null)
    r.emailpassIdentityExists.mockResolvedValue(false)
    r.findUserById.mockResolvedValue(userRow("usr_new") as any)
    sendEmail.mockRejectedValueOnce(new Error("smtp down"))
    const result = await createStaffAccount({ actor: superActor, ...modules(), ...base } as any)
    expect(result).toMatchObject({ email_sent: false, email_error: "smtp down" })
  })

  test("validation and conflict errors", async () => {
    const m = modules()
    await expect(createStaffAccount({ actor: csActor, ...m, ...base } as any)).rejects.toMatchObject({ code: "SUPER_ADMIN_REQUIRED" })
    await expect(createStaffAccount({ actor: superActor, ...m, ...base, email: "bad" } as any)).rejects.toMatchObject({ code: "INVALID_EMAIL" })
    await expect(createStaffAccount({ actor: superActor, ...m, ...base, role: "root" } as any)).rejects.toMatchObject({ code: "INVALID_ROLE" })
    r.findUserByEmail.mockResolvedValueOnce(userRow("usr_x") as any)
    await expect(createStaffAccount({ actor: superActor, ...m, ...base } as any)).rejects.toMatchObject({ code: "EMAIL_ALREADY_STAFF" })
    r.findUserByEmail.mockResolvedValue(null)
    r.emailpassIdentityExists.mockResolvedValueOnce(true)
    await expect(createStaffAccount({ actor: superActor, ...m, ...base } as any)).rejects.toMatchObject({ code: "EMAIL_IDENTITY_EXISTS" })
  })

  test("rolls back the user when identity creation fails, and fails when the row is missing", async () => {
    r.findUserByEmail.mockResolvedValue(null)
    r.emailpassIdentityExists.mockResolvedValue(false)
    const m = modules()
    m.authModule.createAuthIdentities.mockRejectedValueOnce(new Error("identity boom"))
    await expect(createStaffAccount({ actor: superActor, ...m, ...base } as any)).rejects.toThrow("identity boom")
    expect(m.userModule.deleteUsers).toHaveBeenCalledWith(["usr_new"])
    r.findUserById.mockResolvedValueOnce(null)
    await expect(createStaffAccount({ actor: superActor, ...modules(), ...base } as any)).rejects.toMatchObject({ code: "USER_CREATE_FAILED" })
  })
})

describe("resetStaffPassword", () => {
  const input = { actor: superActor, adminOrigin: "https://a.test", targetUserId: "usr_cs1" }

  test("invalidates the password and issues a reset link", async () => {
    r.findUserById.mockResolvedValue(userRow("usr_cs1") as any)
    r.findUserPasswordIdentity.mockResolvedValue({ provider_identity_id: "pi_1", password_hash: "x" })
    const result = await resetStaffPassword(input)
    expect(r.updatePasswordHash).toHaveBeenCalled()
    expect(result.user.account.status).toBe("pending_activation")
    expect(r.issueAccountToken).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ purpose: "reset" }))
  })

  test("guards", async () => {
    await expect(resetStaffPassword({ ...input, targetUserId: "usr_admin" })).rejects.toMatchObject({ code: "SELF_RESET_NOT_ALLOWED" })
    r.findUserById.mockResolvedValueOnce(null)
    await expect(resetStaffPassword(input)).rejects.toMatchObject({ code: "USER_NOT_FOUND" })
    r.findUserById.mockResolvedValueOnce(userRow("usr_cs1", { status: "disabled" }) as any)
    await expect(resetStaffPassword(input)).rejects.toMatchObject({ code: "ACCOUNT_DISABLED" })
    r.findUserById.mockResolvedValueOnce(userRow("usr_cs1") as any)
    r.findUserPasswordIdentity.mockResolvedValueOnce(null)
    await expect(resetStaffPassword(input)).rejects.toMatchObject({ code: "PASSWORD_IDENTITY_MISSING" })
  })
})

describe("setStaffAccountStatus", () => {
  const reason = "staf sudah resign"
  function withUsers(rows: unknown[]) {
    mockClientQuery.mockImplementation(async (sql: string) => (sql.includes('FROM "user"') ? { rows } : { rows: [] }))
  }

  test("disables and re-enables an account", async () => {
    withUsers([userRow("usr_admin", { role: "super_admin" }), userRow("usr_cs1")])
    const disabled = await setStaffAccountStatus({ actor: superActor, targetUserId: "usr_cs1", active: false, reason })
    expect(disabled.account.status).toBe("disabled")
    expect(r.revokeUserTokens).toHaveBeenCalled()

    withUsers([userRow("usr_cs1", { status: "disabled", extra: { status_before_disable: "pending_activation" } })])
    const enabled = await setStaffAccountStatus({ actor: superActor, targetUserId: "usr_cs1", active: true, reason })
    expect(enabled.account.status).toBe("pending_activation")
    expect(mockClientQuery).toHaveBeenCalledWith("COMMIT")
  })

  test("guards and rollback", async () => {
    await expect(setStaffAccountStatus({ actor: superActor, targetUserId: "x", active: "yes", reason })).rejects.toMatchObject({ code: "INVALID_STATUS" })
    await expect(setStaffAccountStatus({ actor: superActor, targetUserId: "usr_admin", active: false, reason })).rejects.toMatchObject({ code: "SELF_LOCKOUT_PROTECTED" })
    withUsers([])
    await expect(setStaffAccountStatus({ actor: superActor, targetUserId: "usr_cs1", active: false, reason })).rejects.toMatchObject({ code: "USER_NOT_FOUND" })
    withUsers([userRow("usr_cs1", { status: "disabled" })])
    await expect(setStaffAccountStatus({ actor: superActor, targetUserId: "usr_cs1", active: false, reason })).rejects.toMatchObject({ code: "ALREADY_DISABLED" })
    withUsers([userRow("usr_cs1")])
    await expect(setStaffAccountStatus({ actor: superActor, targetUserId: "usr_cs1", active: true, reason })).rejects.toMatchObject({ code: "ALREADY_ENABLED" })
    withUsers([userRow("usr_sa", { role: "super_admin" })])
    await expect(setStaffAccountStatus({ actor: superActor, targetUserId: "usr_sa", active: false, reason })).rejects.toMatchObject({ code: "LAST_SUPER_ADMIN_PROTECTED" })
    expect(mockClientQuery).toHaveBeenCalledWith("ROLLBACK")
    expect(mockRelease).toHaveBeenCalled()
  })
})

describe("staff profile & deletion", () => {
  test("updateStaffProfile updates, no-ops when unchanged, and 404s", async () => {
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.startsWith("SELECT")) return { rows: [userRow("usr_cs1")] }
      if (sql.startsWith("UPDATE")) return { rows: [{ ...userRow("usr_cs1"), first_name: "Ani" }] }
      return { rows: [] }
    })
    const updated = await updateStaffProfile({ actor: superActor, targetUserId: "usr_cs1", firstName: "Ani", lastName: "" })
    expect(updated.first_name).toBe("Ani")
    expect(r.insertAccountAuditLog).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ eventType: "profile_updated" }))

    const same = await updateStaffProfile({ actor: superActor, targetUserId: "usr_cs1", firstName: "Siti", lastName: null })
    expect(same.first_name).toBe("Siti")

    mockClientQuery.mockImplementation(async () => ({ rows: [] }))
    await expect(updateStaffProfile({ actor: superActor, targetUserId: "x", firstName: "A", lastName: "" })).rejects.toMatchObject({ code: "USER_NOT_FOUND" })
  })

  test("deleteStaffAccount removes or unlinks identities", async () => {
    mockPoolQuery.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM "user"')) return { rows: [userRow("usr_admin", { role: "super_admin" }), userRow("usr_cs1")] }
      if (sql.includes("FROM auth_identity")) {
        return {
          rows: [
            { id: "ai_1", app_metadata: { user_id: "usr_cs1" } },
            { id: "ai_2", app_metadata: { user_id: "usr_cs1", customer_id: "cus_1" } },
            { id: "ai_3", app_metadata: { user_id: "someone_else" } },
          ],
        }
      }
      return { rows: [] }
    })
    const m = modules()
    const result = await deleteStaffAccount({ actor: superActor, ...m, targetUserId: "usr_cs1", reason: "akun duplikat" } as any)
    expect(result).toEqual({ id: "usr_cs1", deleted: true })
    expect(m.authModule.deleteAuthIdentities).toHaveBeenCalledWith(["ai_1"])
    expect(mockPoolQuery).toHaveBeenCalledWith(expect.stringContaining("UPDATE auth_identity"), ["ai_2", JSON.stringify({ customer_id: "cus_1" })])
  })

  test("deleteStaffAccount guards", async () => {
    const m = modules()
    await expect(deleteStaffAccount({ actor: superActor, ...m, targetUserId: "usr_admin", reason: "akun duplikat" } as any)).rejects.toMatchObject({ code: "SELF_DELETE_PROTECTED" })
    mockPoolQuery.mockResolvedValueOnce({ rows: [] })
    await expect(deleteStaffAccount({ actor: superActor, ...m, targetUserId: "usr_cs1", reason: "akun duplikat" } as any)).rejects.toMatchObject({ code: "USER_NOT_FOUND" })
    mockPoolQuery.mockResolvedValueOnce({ rows: [userRow("usr_sa", { role: "super_admin" })] })
    await expect(deleteStaffAccount({ actor: superActor, ...m, targetUserId: "usr_sa", reason: "akun duplikat" } as any)).rejects.toMatchObject({ code: "LAST_SUPER_ADMIN_PROTECTED" })
  })
})

describe("activation & own password", () => {
  const token = { id: "tok_1", user_id: "usr_cs1", purpose: "activation" as const, failed_attempts: 0, expires_at: "2099-01-01T00:00:00Z", used_at: null }

  test("inspectActivationToken", async () => {
    await expect(inspectActivationToken("")).rejects.toMatchObject({ code: "INVALID_OR_EXPIRED_TOKEN" })
    r.findAccountToken.mockResolvedValue(token)
    r.isTokenUsable.mockReturnValue(true as never)
    r.findUserById.mockResolvedValue(userRow("usr_cs1", { status: "pending_activation" }) as any)
    await expect(inspectActivationToken("raw")).resolves.toMatchObject({ email: "usr_cs1@interdispo.co.id", purpose: "activation" })
    r.findUserById.mockResolvedValue(userRow("usr_cs1") as any)
    await expect(inspectActivationToken("raw")).rejects.toMatchObject({ code: "INVALID_OR_EXPIRED_TOKEN" })
    r.isTokenUsable.mockReturnValue(false as never)
    await expect(inspectActivationToken("raw")).rejects.toMatchObject({ code: "INVALID_OR_EXPIRED_TOKEN" })
  })

  test("activateStaffAccount sets the password and activates", async () => {
    r.findAccountToken.mockResolvedValue({ ...token, purpose: "reset" })
    r.isTokenUsable.mockReturnValue(true as never)
    r.findUserById.mockResolvedValue(userRow("usr_cs1", { status: "pending_activation" }) as any)
    r.findUserPasswordIdentity.mockResolvedValue({ provider_identity_id: "pi_1", password_hash: null })
    const result = await activateStaffAccount({ token: "raw", newPassword: "Sangat-Kuat-2026!", ipAddress: null })
    expect(result).toEqual({ email: "usr_cs1@interdispo.co.id", firstName: "Siti", purpose: "reset" })
    expect(mockClientQuery).toHaveBeenCalledWith("COMMIT")

    await expect(activateStaffAccount({ token: "raw", newPassword: "123", ipAddress: null })).rejects.toMatchObject({ code: "WEAK_PASSWORD" })
    r.findUserPasswordIdentity.mockResolvedValueOnce(null)
    await expect(activateStaffAccount({ token: "raw", newPassword: "Sangat-Kuat-2026!", ipAddress: null })).rejects.toMatchObject({ code: "INVALID_OR_EXPIRED_TOKEN" })
    r.findUserById.mockResolvedValueOnce(null)
    await expect(activateStaffAccount({ token: "raw", newPassword: "Sangat-Kuat-2026!", ipAddress: null })).rejects.toMatchObject({ code: "INVALID_OR_EXPIRED_TOKEN" })
    r.isTokenUsable.mockReturnValueOnce(false as never)
    await expect(activateStaffAccount({ token: "raw", newPassword: "x", ipAddress: null })).rejects.toMatchObject({ code: "INVALID_OR_EXPIRED_TOKEN" })
    await expect(activateStaffAccount({ token: 5, newPassword: "x", ipAddress: null })).rejects.toMatchObject({ code: "INVALID_OR_EXPIRED_TOKEN" })
  })

  test("changeOwnPassword", async () => {
    const base = { userId: "usr_cs1", ipAddress: null }
    await expect(changeOwnPassword({ ...base, currentPassword: "", newPassword: "x" })).rejects.toMatchObject({ code: "CURRENT_PASSWORD_REQUIRED" })
    r.findUserById.mockResolvedValueOnce(null)
    await expect(changeOwnPassword({ ...base, currentPassword: "Lama-Kuat-2026!", newPassword: "Baru-Kuat-2026!" })).rejects.toMatchObject({ code: "USER_NOT_FOUND" })
    r.findUserById.mockResolvedValue(userRow("usr_cs1") as any)
    await expect(changeOwnPassword({ ...base, currentPassword: "Lama-Kuat-2026!", newPassword: "123" })).rejects.toMatchObject({ code: "WEAK_PASSWORD" })
    await expect(changeOwnPassword({ ...base, currentPassword: "Sama-Kuat-2026!", newPassword: "Sama-Kuat-2026!" })).rejects.toMatchObject({ code: "WEAK_PASSWORD" })
    r.findUserPasswordIdentity.mockResolvedValue({ provider_identity_id: "pi_1", password_hash: "hash:Lama-Kuat-2026!" })
    await expect(changeOwnPassword({ ...base, currentPassword: "Salah-Kuat-2026!", newPassword: "Baru-Kuat-2026!" })).rejects.toMatchObject({ code: "INVALID_CURRENT_PASSWORD" })
    await changeOwnPassword({ ...base, currentPassword: "Lama-Kuat-2026!", newPassword: "Baru-Kuat-2026!" })
    expect(r.updatePasswordHash).toHaveBeenCalledWith(expect.anything(), "pi_1", "hash:Baru-Kuat-2026!")
  })
})

describe("http helpers", () => {
  const access = getUserEffectiveAccess as jest.Mock

  test("request ip & admin origin", () => {
    expect(getRequestIp({ headers: { "x-forwarded-for": "9.9.9.9, 1.1.1.1" } } as any)).toBe("9.9.9.9")
    expect(getRequestIp({ headers: {}, ip: "" } as any)).toBeNull()
    process.env.ADMIN_PUBLIC_URL = "https://admin.test/"
    expect(resolveAdminOrigin({ headers: {} } as any)).toBe("https://admin.test")
    delete process.env.ADMIN_PUBLIC_URL
    expect(resolveAdminOrigin({ headers: { "x-forwarded-proto": "https", "x-forwarded-host": "api.x.id" } } as any)).toBe("https://api.x.id")
    expect(resolveAdminOrigin({ headers: {}, protocol: "http" } as any)).toBe("http://localhost:9000")
  })

  test("resolveStaffActor", async () => {
    const res = makeRes()
    expect(await resolveStaffActor({ headers: {} } as any, res as any)).toBeNull()
    expect(res.statusCode).toBe(401)
    access.mockResolvedValueOnce({ user: { id: "u1", email: "u1@x.id" }, access: { isSuperAdmin: true } })
    await expect(resolveStaffActor({ headers: {}, ip: "2.2.2.2", auth_context: { actor_id: "u1" } } as any, makeRes() as any)).resolves.toEqual({
      userId: "u1", email: "u1@x.id", isSuperAdmin: true, ipAddress: "2.2.2.2",
    })
  })

  test("sendAccountError maps statuses", () => {
    for (const [status, type] of [[403, "not_allowed"], [409, "duplicate_error"], [400, "invalid_data"]] as const) {
      const res = makeRes()
      sendAccountError(res as any, new RbacStoreError(status, "X", "msg"), "fallback")
      expect(res.body.type).toBe(type)
    }
    const res = makeRes()
    sendAccountError(res as any, new Error("boom"), "fallback")
    expect(res.statusCode).toBe(500)
  })

  test("adminAccountStatusGate", async () => {
    const next = jest.fn()
    await adminAccountStatusGate({ headers: {} } as any, makeRes() as any, next)
    expect(next).toHaveBeenCalledTimes(1)
    for (const status of ["disabled", "pending_activation"]) {
      access.mockResolvedValueOnce({ user: { metadata: { interdispo_account: { status } } } })
      const res = makeRes()
      await adminAccountStatusGate({ auth_context: { actor_id: "u1", actor_type: "user" } } as any, res as any, next)
      expect(res.statusCode).toBe(401)
    }
    access.mockResolvedValueOnce({ user: { metadata: {} } })
    await adminAccountStatusGate({ auth_context: { actor_id: "u1" } } as any, makeRes() as any, next)
    expect(next).toHaveBeenCalledTimes(2)
  })

  test("adminLoginStatusGate", async () => {
    const next = jest.fn()
    const req = (password: string) => ({ method: "POST", body: { email: "a@x.id", password } }) as any
    await adminLoginStatusGate({ method: "GET", body: {} } as any, makeRes() as any, next)
    r.findUserByEmail.mockResolvedValueOnce(null)
    await adminLoginStatusGate(req("p"), makeRes() as any, next)
    expect(next).toHaveBeenCalledTimes(2)

    r.findUserByEmail.mockResolvedValue(userRow("usr_cs1", { status: "disabled" }) as any)
    r.findUserPasswordIdentity.mockResolvedValue({ provider_identity_id: "pi", password_hash: "hash:right" })
    await adminLoginStatusGate(req("wrong"), makeRes() as any, next)
    expect(next).toHaveBeenCalledTimes(3)
    const res = makeRes()
    await adminLoginStatusGate(req("right"), res as any, next)
    expect(res.statusCode).toBe(403)
    expect(res.body.code).toBe("ACCOUNT_DISABLED")

    r.findUserByEmail.mockRejectedValueOnce(new Error("db"))
    await adminLoginStatusGate(req("right"), makeRes() as any, next)
    expect(next).toHaveBeenCalledTimes(4)
  })
})

const mockQuery = jest.fn()
const mockClientQuery = jest.fn()
const mockRelease = jest.fn()

jest.mock("../../src/lib/rbac-role-loader", () => ({ ensureRoleRegistry: async () => undefined }))
jest.mock("../../src/lib/db", () => ({
  getPgPool: () => ({
    query: mockQuery,
    connect: async () => ({ query: mockClientQuery, release: mockRelease }),
  }),
}))

import {
  RbacStoreError,
  getUserEffectiveAccess,
  listRbacAuditLogs,
  listRbacUsers,
  updateUserRbacAccess,
  validateAndBuildNextAccess,
} from "../../src/lib/rbac-store"

describe("rbac-store validation, listing, update, and audit logs", () => {
  const prevBootstrap = process.env.RBAC_BOOTSTRAP_SUPER_ADMINS

  beforeEach(() => {
    jest.clearAllMocks()
    delete process.env.REDIS_URL
    delete process.env.REDIS_CACHE_URL
    process.env.RBAC_BOOTSTRAP_SUPER_ADMINS = "owner@interdispo.id"
  })

  afterAll(() => {
    if (prevBootstrap === undefined) delete process.env.RBAC_BOOTSTRAP_SUPER_ADMINS
    else process.env.RBAC_BOOTSTRAP_SUPER_ADMINS = prevBootstrap
  })

  test("validateAndBuildNextAccess enforces reason length, valid role, super_admin guard, last super_admin, and self-lockout", () => {
    expect(() =>
      validateAndBuildNextAccess({
        actorUserId: "u1",
        actorIsSuperAdmin: true,
        targetUserId: "u2",
        targetCurrentRole: "admin_cs",
        superAdminCount: 1,
        nextRole: "admin_cs",
        nextOverrides: undefined,
        reason: "abc",
      })
    ).toThrow(RbacStoreError)

    expect(() =>
      validateAndBuildNextAccess({
        actorUserId: "u1",
        actorIsSuperAdmin: true,
        targetUserId: "u2",
        targetCurrentRole: "admin_cs",
        superAdminCount: 1,
        nextRole: "unknown_role",
        nextOverrides: undefined,
        reason: "Update role user",
      })
    ).toThrow(/Role tidak valid/)

    expect(() =>
      validateAndBuildNextAccess({
        actorUserId: "u1",
        actorIsSuperAdmin: false,
        targetUserId: "u2",
        targetCurrentRole: "admin_cs",
        superAdminCount: 1,
        nextRole: "super_admin",
        nextOverrides: undefined,
        reason: "Promote to super admin",
      })
    ).toThrow(/Hanya Super Admin/)

    expect(() =>
      validateAndBuildNextAccess({
        actorUserId: "u1",
        actorIsSuperAdmin: true,
        targetUserId: "u1",
        targetCurrentRole: "super_admin",
        superAdminCount: 1,
        nextRole: "admin_cs",
        nextOverrides: undefined,
        reason: "Demote last super admin",
      })
    ).toThrow(/Super Admin terakhir/)

    expect(() =>
      validateAndBuildNextAccess({
        actorUserId: "u1",
        actorIsSuperAdmin: true,
        targetUserId: "u1",
        targetCurrentRole: "super_admin",
        superAdminCount: 2,
        nextRole: "admin_cs",
        nextOverrides: { "module.team_access": false },
        reason: "Remove own team access",
      })
    ).toThrow(/SELF_LOCKOUT_PROTECTED|Tim & Hak Akses/)
  })

  test("getUserEffectiveAccess & listRbacUsers resolve bootstrap allowlist and stored overrides", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] })
    await expect(getUserEffectiveAccess("missing")).resolves.toBeNull()

    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: "u_owner",
          email: "owner@interdispo.id",
          first_name: "Febry",
          last_name: "P",
          metadata: null,
          updated_at: "2026-12-08T00:00:00Z",
        },
      ],
    })
    const owner = await getUserEffectiveAccess("u_owner")
    expect(owner?.access.isSuperAdmin).toBe(true)

    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: "u_owner",
          email: "owner@interdispo.id",
          first_name: "Febry",
          last_name: null,
          metadata: null,
          updated_at: null,
        },
        {
          id: "u_wh",
          email: "gudang@interdispo.id",
          first_name: "Gudang",
          last_name: null,
          metadata: { interdispo_access: { version: 1, role: "warehouse_staff", overrides: {} } },
          updated_at: null,
        },
      ],
    })
    const listed = await listRbacUsers()
    expect(listed.super_admin_count).toBe(1)
    expect(listed.users.map((u) => u.access.role)).toEqual(["super_admin", "warehouse_staff"])
  })

  test("updateUserRbacAccess updates metadata, writes audit log, and rolls back on missing user", async () => {
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM "user"')) return { rows: [] }
      return { rows: [] }
    })

    await expect(
      updateUserRbacAccess({
        actorUserId: "u_owner",
        actorEmail: "owner@interdispo.id",
        actorIsSuperAdmin: true,
        targetUserId: "u_missing",
        role: "warehouse_staff",
        overrides: undefined,
        reason: "Assign warehouse staff",
        ipAddress: "127.0.0.1",
      })
    ).rejects.toMatchObject({ status: 404, code: "USER_NOT_FOUND" })
    expect(mockClientQuery).toHaveBeenCalledWith("ROLLBACK")

    mockClientQuery.mockReset()
    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes('FROM "user"')) {
        return {
          rows: [
            {
              id: "u_owner",
              email: "owner@interdispo.id",
              first_name: "Owner",
              last_name: null,
              metadata: { interdispo_access: { version: 1, role: "super_admin", overrides: {} } },
              updated_at: null,
            },
            {
              id: "u_staff",
              email: "staff@interdispo.id",
              first_name: "Staff",
              last_name: null,
              metadata: { interdispo_access: { version: 1, role: "admin_cs", overrides: {} } },
              updated_at: null,
            },
          ],
        }
      }
      if (sql.includes('UPDATE "user"')) {
        return {
          rows: [
            {
              id: "u_staff",
              email: "staff@interdispo.id",
              first_name: "Staff",
              last_name: null,
              metadata: { interdispo_access: { version: 1, role: "warehouse_staff", overrides: {} } },
              updated_at: "2026-12-08T05:00:00Z",
            },
          ],
        }
      }
      return { rows: [] }
    })

    const updated = await updateUserRbacAccess({
      actorUserId: "u_owner",
      actorEmail: "owner@interdispo.id",
      actorIsSuperAdmin: true,
      targetUserId: "u_staff",
      role: "warehouse_staff",
      overrides: undefined,
      reason: "Rotasi ke gudang pusat",
      ipAddress: "10.0.0.1",
    })
    expect(updated.user.access.role).toBe("warehouse_staff")
    expect(updated.audit_log_id).toMatch(/^rbac_log_/)
    expect(mockClientQuery).toHaveBeenCalledWith("COMMIT")
  })

  test("listRbacAuditLogs applies optional targetUserId filter and pagination", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ count: "1" }] })
      .mockResolvedValueOnce({
        rows: [{ id: "rbac_log_1", target_user_id: "u_staff", reason: "Rotasi ke gudang" }],
      })

    const logs = await listRbacAuditLogs({ targetUserId: "u_staff", limit: 20, offset: 0 })
    expect(logs.count).toBe(1)
    expect(logs.logs).toHaveLength(1)
  })
})

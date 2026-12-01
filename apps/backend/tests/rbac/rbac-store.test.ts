import { RbacStoreError, validateAndBuildNextAccess } from "../../src/lib/rbac-store"

describe("RBAC Store Mutation Validation", () => {
  test("rejects short or empty reason with 400 INVALID_REASON", () => {
    expect(() =>
      validateAndBuildNextAccess({
        actorUserId: "usr_sa",
        actorIsSuperAdmin: true,
        targetUserId: "usr_cs",
        targetCurrentRole: "admin_cs",
        superAdminCount: 1,
        nextRole: "warehouse_staff",
        nextOverrides: {},
        reason: "ok",
      })
    ).toThrow(RbacStoreError)

    try {
      validateAndBuildNextAccess({
        actorUserId: "usr_sa",
        actorIsSuperAdmin: true,
        targetUserId: "usr_cs",
        targetCurrentRole: "admin_cs",
        superAdminCount: 1,
        nextRole: "warehouse_staff",
        nextOverrides: {},
        reason: "ok",
      })
    } catch (err) {
      expect((err as RbacStoreError).code).toBe("INVALID_REASON")
      expect((err as RbacStoreError).status).toBe(400)
    }
  })

  test("protects the last super_admin from demotion with LAST_SUPER_ADMIN_PROTECTED", () => {
    expect.assertions(2)
    try {
      validateAndBuildNextAccess({
        actorUserId: "usr_sa",
        actorIsSuperAdmin: true,
        targetUserId: "usr_sa",
        targetCurrentRole: "super_admin",
        superAdminCount: 1,
        nextRole: "admin_cs",
        nextOverrides: {},
        reason: "Uji penurunan super admin terakhir",
      })
    } catch (err) {
      expect((err as RbacStoreError).code).toBe("LAST_SUPER_ADMIN_PROTECTED")
      expect((err as RbacStoreError).status).toBe(400)
    }
  })

  test("prevents actor from disabling module.team_access on their own account", () => {
    expect.assertions(2)
    try {
      validateAndBuildNextAccess({
        actorUserId: "usr_manager",
        actorIsSuperAdmin: false,
        targetUserId: "usr_manager",
        targetCurrentRole: "admin_cs",
        superAdminCount: 1,
        nextRole: "admin_cs",
        nextOverrides: { "module.team_access": false },
        reason: "Uji self-lockout tim & hak akses",
      })
    } catch (err) {
      expect((err as RbacStoreError).code).toBe("SELF_LOCKOUT_PROTECTED")
      expect((err as RbacStoreError).status).toBe(400)
    }
  })

  test("blocks non-super_admin from promoting or editing a super_admin account", () => {
    expect.assertions(2)
    try {
      validateAndBuildNextAccess({
        actorUserId: "usr_delegated",
        actorIsSuperAdmin: false,
        targetUserId: "usr_target",
        targetCurrentRole: "admin_cs",
        superAdminCount: 1,
        nextRole: "super_admin",
        nextOverrides: {},
        reason: "Mencoba eskalasi menjadi super admin",
      })
    } catch (err) {
      expect((err as RbacStoreError).code).toBe("SUPER_ADMIN_REQUIRED")
      expect((err as RbacStoreError).status).toBe(403)
    }
  })
})

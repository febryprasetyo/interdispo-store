jest.mock("../../src/lib/db", () => ({ getPgPool: () => ({ query: jest.fn() }) }))

import {
  applyStoredRoles,
  getRoleLabel,
  isValidRole,
  listRoleDefinitions,
  normalizePermissionSet,
  resolveEffectiveAccess,
  ROLE_PRESETS,
} from "../../src/lib/rbac"
import { slugifyRoleKey } from "../../src/lib/rbac-role-service"

describe("dynamic RBAC role registry", () => {
  afterEach(() => applyStoredRoles([]))

  test("system roles are always registered; unknown keys are invalid", () => {
    expect(listRoleDefinitions().map((r) => r.key)).toEqual(["super_admin", "admin_cs", "warehouse_staff"])
    expect(isValidRole("finance_staff")).toBe(false)
  })

  test("custom role resolves with its own preset and label", () => {
    applyStoredRoles([
      {
        key: "finance_staff",
        name: "Staf Keuangan",
        description: null,
        permissions: { "module.customers": true, "action.adjust_points": true, "action.export_csv": true },
        updated_at: null,
      },
    ])
    expect(isValidRole("finance_staff")).toBe(true)
    const access = resolveEffectiveAccess({ role: "finance_staff", overrides: { "module.dashboard": true } })
    expect(access.role).toBe("finance_staff")
    expect(access.roleLabel).toBe("Staf Keuangan")
    expect(access.permissions["module.customers"]).toBe(true)
    expect(access.permissions["action.adjust_points"]).toBe(true)
    // export_csv had no parent module when the preset was stored, so the preset keeps it off
    expect(access.permissions["action.export_csv"]).toBe(false)
    expect(access.overrides).toEqual({ "module.dashboard": true })
  })

  test("stored edits change system presets, but Super Admin stays locked", () => {
    applyStoredRoles([
      { key: "warehouse_staff", name: "x", description: null, permissions: { "module.dashboard": true }, updated_at: null },
      { key: "super_admin", name: "x", description: null, permissions: {}, updated_at: null },
    ])
    const gudang = resolveEffectiveAccess({ role: "warehouse_staff" })
    expect(gudang.permissions["module.dashboard"]).toBe(true)
    expect(gudang.permissions["module.shipping"]).toBe(false)
    expect(getRoleLabel("warehouse_staff")).toBe("Staf Gudang")
    const superAdmin = resolveEffectiveAccess({ role: "super_admin" })
    expect(Object.values(superAdmin.permissions).every(Boolean)).toBe(true)
  })

  test("deleted custom role falls back to Admin CS", () => {
    applyStoredRoles([])
    const access = resolveEffectiveAccess({ role: "finance_staff" })
    expect(access.role).toBe("admin_cs")
    expect(access.permissions).toEqual(ROLE_PRESETS.admin_cs)
  })

  test("normalizePermissionSet forces actions off without a parent module", () => {
    const set = normalizePermissionSet({ "action.dispatch_pickup": true, "module.dashboard": "yes" })
    expect(set["action.dispatch_pickup"]).toBe(false)
    expect(set["module.dashboard"]).toBe(false)
  })

  test("slugifyRoleKey builds a safe key from the role name", () => {
    expect(slugifyRoleKey("Staf Keuangan & Pajak")).toBe("staf_keuangan_pajak")
    expect(slugifyRoleKey("  Gudang 2  ")).toBe("gudang_2")
    expect(slugifyRoleKey("3PL Partner")).toBe("r_3pl_partner")
  })
})

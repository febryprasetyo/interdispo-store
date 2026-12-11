const mockQuery = jest.fn()
jest.mock("../../src/lib/db", () => ({ getPgPool: () => ({ query: mockQuery }) }))

const mockStoredRoles: Array<Record<string, unknown>> = []
jest.mock("../../src/lib/rbac-role-loader", () => ({
  ensureRoleRegistry: jest.fn(async () => {
    const { applyStoredRoles } = jest.requireActual("../../src/lib/rbac")
    applyStoredRoles(mockStoredRoles)
  }),
}))
jest.mock("../../src/lib/rbac-store", () => {
  const actual = jest.requireActual("../../src/lib/rbac-store")
  return { ...actual, invalidateAllUserAccessCache: jest.fn() }
})

import { ALL_PERMISSION_KEYS } from "../../src/lib/rbac"
import { createRole, deleteRole, listRoles, slugifyRoleKey, updateRole } from "../../src/lib/rbac-role-service"

const actor = { userId: "usr_admin", email: "boss@interdispo.co.id", isSuperAdmin: true, ipAddress: null }
const moduleKey = ALL_PERMISSION_KEYS.find((k) => k.startsWith("module."))!
const reason = "kebutuhan tim keuangan"
let users: unknown[] = []

function user(id: string, role: string) {
  return { id, email: `${id}@x.id`, first_name: null, last_name: null, metadata: { interdispo_access: { version: 1, role, overrides: {} } } }
}

beforeEach(() => {
  mockStoredRoles.length = 0
  users = [user("usr_admin", "super_admin"), user("usr_cs", "admin_cs")]
  mockQuery.mockReset()
  mockQuery.mockImplementation(async (sql: string, params: unknown[] = []) => {
    if (sql.includes('FROM "user"')) return { rows: users }
    if (sql.includes("INSERT INTO interdispo_rbac_roles")) {
      const [key, name, description] = params as string[]
      const permissions = JSON.parse(String(sql.includes("ON CONFLICT") ? params[4] : params[3]))
      const existing = mockStoredRoles.findIndex((row) => row.key === key)
      const row = { key, name, description, permissions, updated_at: null }
      if (existing >= 0) mockStoredRoles[existing] = row
      else mockStoredRoles.push(row)
    }
    if (sql.includes("DELETE FROM interdispo_rbac_roles")) {
      const i = mockStoredRoles.findIndex((row) => row.key === params[0])
      if (i >= 0) mockStoredRoles.splice(i, 1)
    }
    return { rows: [] }
  })
})

test("slugifyRoleKey", () => {
  expect(slugifyRoleKey("Staf Keuangan!")).toBe("staf_keuangan")
  expect(slugifyRoleKey("1 Gudang")).toBe("r_1_gudang")
})

test("listRoles returns system roles with user counts and full super admin permissions", async () => {
  const roles = await listRoles()
  const sa = roles.find((r) => r.key === "super_admin")!
  expect(sa.is_super_admin).toBe(true)
  expect(Object.values(sa.permissions).every(Boolean)).toBe(true)
  expect(roles.find((r) => r.key === "admin_cs")!.user_count).toBe(1)
})

test("create, update and delete a custom role", async () => {
  const created = await createRole({ actor, name: " Staf  Keuangan ", description: "Tim finance", permissions: { [moduleKey]: true }, reason })
  expect(created).toMatchObject({ key: "staf_keuangan", name: "Staf Keuangan", is_system: false })

  const updated = await updateRole({ actor, key: "staf_keuangan", name: "Staf Keuangan Pusat", description: "", permissions: { [moduleKey]: true }, reason })
  expect(updated.name).toBe("Staf Keuangan Pusat")
  expect(updated.description).toBe("Tim finance")

  await deleteRole({ actor, key: "staf_keuangan", reason })
  expect((await listRoles()).some((r) => r.key === "staf_keuangan")).toBe(false)
  const events = mockQuery.mock.calls.filter((c) => String(c[0]).includes("interdispo_rbac_audit_log")).map((c) => (c[1] as unknown[])[9])
  expect(events).toEqual(["role_created", "role_updated", "role_deleted"])
})

test("updating a system role keeps its name", async () => {
  const updated = await updateRole({ actor, key: "admin_cs", name: "Diganti", description: null, permissions: { [moduleKey]: true }, reason })
  expect(updated.name).not.toBe("Diganti")
  expect(updated.is_system).toBe(true)
})

test("validation guards", async () => {
  const base = { actor, description: null, permissions: { [moduleKey]: true }, reason }
  await expect(createRole({ ...base, actor: { ...actor, isSuperAdmin: false }, name: "Staf Baru" })).rejects.toMatchObject({ code: "SUPER_ADMIN_REQUIRED" })
  await expect(createRole({ ...base, name: "ab" })).rejects.toMatchObject({ code: "INVALID_ROLE_NAME" })
  await expect(createRole({ ...base, name: "!!!" })).rejects.toMatchObject({ code: "INVALID_ROLE_NAME" })
  await expect(createRole({ ...base, name: "Staf Baru", permissions: null })).rejects.toMatchObject({ code: "INVALID_PERMISSIONS" })
  await expect(createRole({ ...base, name: "Staf Baru", permissions: {} })).rejects.toMatchObject({ code: "EMPTY_ROLE" })
  await expect(createRole({ ...base, name: "Super Admin" })).rejects.toMatchObject({ code: "ROLE_EXISTS" })

  await createRole({ ...base, name: "Staf Satu" })
  await createRole({ ...base, name: "Staf Dua" })
  await expect(updateRole({ ...base, key: "staf_dua", name: "Staf Satu" })).rejects.toMatchObject({ code: "ROLE_EXISTS" })
  await expect(updateRole({ ...base, key: "nope", name: "X" })).rejects.toMatchObject({ code: "ROLE_NOT_FOUND" })
  await expect(updateRole({ ...base, key: "super_admin", name: "X" })).rejects.toMatchObject({ code: "SUPER_ADMIN_LOCKED" })

  await expect(deleteRole({ actor, key: "nope", reason })).rejects.toMatchObject({ code: "ROLE_NOT_FOUND" })
  await expect(deleteRole({ actor, key: "admin_cs", reason })).rejects.toMatchObject({ code: "SYSTEM_ROLE_LOCKED" })
  users.push(user("usr_fin", "staf_satu"))
  await expect(deleteRole({ actor, key: "staf_satu", reason })).rejects.toMatchObject({ code: "ROLE_IN_USE" })
})

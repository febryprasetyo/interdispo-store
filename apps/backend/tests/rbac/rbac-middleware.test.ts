import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveEffectiveAccess } from "../../src/lib/rbac"
import {
  buildForbiddenPayload,
  createPermissionMiddleware,
  guardUserAccessMutation,
} from "../../src/api/rbac-middleware"

function createMockRes() {
  const res: Record<string, unknown> = { statusCode: 200, body: null }
  res.status = (code: number) => {
    res.statusCode = code
    return res
  }
  res.json = (payload: unknown) => {
    res.body = payload
    return res
  }
  return res as unknown as MedusaResponse & {
    statusCode: number
    body: Record<string, unknown> | null
  }
}

describe("RBAC Middleware Enforcement", () => {
  test("admin_cs without override is rejected with 403 RBAC_FORBIDDEN on inventory mutation", async () => {
    const csAccess = resolveEffectiveAccess({
      version: 1,
      role: "admin_cs",
      overrides: {},
    })
    const mw = createPermissionMiddleware(["action.adjust_inventory"], async () => ({
      access: csAccess,
    }))
    const req = {
      method: "POST",
      auth_context: { actor_id: "usr_cs" },
    } as unknown as MedusaRequest
    const res = createMockRes()
    const next = jest.fn()

    await mw(req, res, next)

    expect(next).not.toHaveBeenCalled()
    expect(res.statusCode).toBe(403)
    expect(res.body).toEqual(
      buildForbiddenPayload("action.adjust_inventory", "admin_cs")
    )
  })

  test("Akun A (admin_cs + custom shipping/dispatch_pickup) passes dispatch_pickup but fails adjust_inventory", async () => {
    const akunAAccess = resolveEffectiveAccess({
      version: 1,
      role: "admin_cs",
      overrides: {
        "module.shipping": true,
        "module.inventory": true,
        "action.dispatch_pickup": true,
        "action.adjust_inventory": false,
      },
    })
    const lookup = async () => ({ access: akunAAccess })

    const allowMw = createPermissionMiddleware(["action.dispatch_pickup"], lookup)
    const allowRes = createMockRes()
    const allowNext = jest.fn()
    await allowMw(
      { method: "POST", auth_context: { actor_id: "usr_a" } } as unknown as MedusaRequest,
      allowRes,
      allowNext
    )
    expect(allowNext).toHaveBeenCalledTimes(1)

    const denyMw = createPermissionMiddleware(["action.adjust_inventory"], lookup)
    const denyRes = createMockRes()
    const denyNext = jest.fn()
    await denyMw(
      { method: "POST", auth_context: { actor_id: "usr_a" } } as unknown as MedusaRequest,
      denyRes,
      denyNext
    )
    expect(denyNext).not.toHaveBeenCalled()
    expect(denyRes.statusCode).toBe(403)
    expect(denyRes.body?.code).toBe("RBAC_FORBIDDEN")
  })

  test("guardUserAccessMutation rejects metadata.interdispo_access injection on /admin/users", () => {
    const req = {
      method: "POST",
      body: {
        email: "new@interdispo.id",
        metadata: { interdispo_access: { role: "super_admin" } },
      },
    } as unknown as MedusaRequest
    const res = createMockRes()
    const next = jest.fn()

    guardUserAccessMutation(req, res, next)

    expect(next).not.toHaveBeenCalled()
    expect(res.statusCode).toBe(403)
    expect(res.body?.code).toBe("RBAC_FORBIDDEN")
  })

  test("guardUserAccessMutation allows safe metadata fields on /admin/users/:id", () => {
    const req = {
      method: "POST",
      body: {
        first_name: "Siti",
        metadata: { department: "CS" },
      },
    } as unknown as MedusaRequest
    const res = createMockRes()
    const next = jest.fn()

    guardUserAccessMutation(req, res, next)

    expect(next).toHaveBeenCalledTimes(1)
  })

  test("exemptUsersMe allows GET /admin/users/me for admin_cs while blocking GET /admin/users and POST /admin/users/:id", async () => {
    const csAccess = resolveEffectiveAccess({
      version: 1,
      role: "admin_cs",
      overrides: {},
    })
    const mw = createPermissionMiddleware(
      ["module.team_access"],
      async () => ({ access: csAccess }),
      { exemptUsersMe: true }
    )

    const meNext = jest.fn()
    await mw(
      {
        method: "GET",
        baseUrl: "/admin/users",
        path: "/me",
        originalUrl: "/admin/users/me",
        params: {},
        auth_context: { actor_id: "usr_cs" },
      } as unknown as MedusaRequest,
      createMockRes(),
      meNext
    )
    expect(meNext).toHaveBeenCalledTimes(1)

    const listRes = createMockRes()
    const listNext = jest.fn()
    await mw(
      {
        method: "GET",
        baseUrl: "/admin/users",
        path: "/",
        originalUrl: "/admin/users",
        params: {},
        auth_context: { actor_id: "usr_cs" },
      } as unknown as MedusaRequest,
      listRes,
      listNext
    )
    expect(listNext).not.toHaveBeenCalled()
    expect(listRes.statusCode).toBe(403)
    expect(listRes.body?.code).toBe("RBAC_FORBIDDEN")

    const mutRes = createMockRes()
    const mutNext = jest.fn()
    await mw(
      {
        method: "POST",
        baseUrl: "/admin/users/usr_123",
        path: "/",
        originalUrl: "/admin/users/usr_123",
        params: { id: "usr_123" },
        auth_context: { actor_id: "usr_cs" },
      } as unknown as MedusaRequest,
      mutRes,
      mutNext
    )
    expect(mutNext).not.toHaveBeenCalled()
    expect(mutRes.statusCode).toBe(403)
    expect(mutRes.body?.code).toBe("RBAC_FORBIDDEN")
  })
})

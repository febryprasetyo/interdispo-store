import {
  getDefaultLandingRoute,
  normalizeOverrides,
  resolveEffectiveAccess,
  ROLE_PRESETS,
} from "../../src/lib/rbac"

describe("RBAC Pure Resolver", () => {
  test("super_admin unlocks all 20 permissions and ignores downward overrides", () => {
    const result = resolveEffectiveAccess({
      version: 1,
      role: "super_admin",
      overrides: {
        "module.team_access": false,
        "action.approve_refund": false,
      },
    })

    expect(result.isSuperAdmin).toBe(true)
    expect(result.hasCustomOverrides).toBe(false)
    expect(result.overrides).toEqual({})
    expect(Object.keys(result.permissions)).toHaveLength(21)
    for (const value of Object.values(result.permissions)) {
      expect(value).toBe(true)
    }
  })

  test("admin_cs preset enables expected modules and locks all sensitive actions", () => {
    const result = resolveEffectiveAccess({
      version: 1,
      role: "admin_cs",
      overrides: {},
    })

    expect(result.permissions["module.dashboard"]).toBe(true)
    expect(result.permissions["module.orders"]).toBe(true)
    expect(result.permissions["module.returns"]).toBe(true)
    expect(result.permissions["module.customers"]).toBe(true)
    expect(result.permissions["module.shipping"]).toBe(false)
    expect(result.permissions["module.inventory"]).toBe(false)
    expect(result.permissions["module.products"]).toBe(false)
    expect(result.permissions["action.approve_refund"]).toBe(false)
    expect(result.permissions["action.export_csv"]).toBe(false)
  })

  test("warehouse_staff preset unlocks shipping, inventory, adjust_inventory, and dispatch_pickup", () => {
    const result = resolveEffectiveAccess({
      version: 1,
      role: "warehouse_staff",
      overrides: {},
    })

    expect(result.permissions["module.dashboard"]).toBe(false)
    expect(result.permissions["module.shipping"]).toBe(true)
    expect(result.permissions["module.inventory"]).toBe(true)
    expect(result.permissions["action.adjust_inventory"]).toBe(true)
    expect(result.permissions["action.dispatch_pickup"]).toBe(true)
    expect(result.permissions["action.approve_refund"]).toBe(false)
    expect(getDefaultLandingRoute(result)).toBe("/app/shipping")
  })

  test("Akun A scenario: admin_cs with shipping + inventory + dispatch_pickup ON and adjust_inventory OFF", () => {
    const result = resolveEffectiveAccess({
      version: 1,
      role: "admin_cs",
      overrides: {
        "module.shipping": true,
        "module.inventory": true,
        "action.dispatch_pickup": true,
        "action.adjust_inventory": false,
      },
    })

    expect(result.hasCustomOverrides).toBe(true)
    expect(result.permissions["module.shipping"]).toBe(true)
    expect(result.permissions["module.inventory"]).toBe(true)
    expect(result.permissions["action.dispatch_pickup"]).toBe(true)
    expect(result.permissions["action.adjust_inventory"]).toBe(false)
    expect(result.permissions["action.approve_refund"]).toBe(false)
    expect(result.overrides).toEqual({
      "module.shipping": true,
      "module.inventory": true,
      "action.dispatch_pickup": true,
    })
  })

  test("parent-child dependency forces sensitive action OFF when parent module is OFF", () => {
    const result = resolveEffectiveAccess({
      version: 1,
      role: "warehouse_staff",
      overrides: {
        "module.inventory": false,
        "action.adjust_inventory": true,
      },
    })

    expect(result.permissions["module.inventory"]).toBe(false)
    expect(result.permissions["action.adjust_inventory"]).toBe(false)
  })

  test("normalizeOverrides strips entries that match role preset", () => {
    const normalized = normalizeOverrides("admin_cs", {
      "module.orders": ROLE_PRESETS.admin_cs["module.orders"],
      "module.shipping": true,
    })

    expect(normalized).toEqual({
      "module.shipping": true,
    })
  })

  test("fail-closed fallback when access metadata is missing defaults to admin_cs", () => {
    const result = resolveEffectiveAccess(null)
    expect(result.role).toBe("admin_cs")
    expect(result.permissions["module.team_access"]).toBe(false)
    expect(getDefaultLandingRoute(result)).toBe("/app/overview")
  })
  test("admin_cs & warehouse_staff default to no storefront CMS access", () => {
    for (const role of ["admin_cs", "warehouse_staff"] as const) {
      const result = resolveEffectiveAccess({ version: 1, role, overrides: {} })
      expect(result.permissions["module.storefront_cms"]).toBe(false)
      expect(result.permissions["action.manage_storefront_cms"]).toBe(false)
    }
  })

  test("manage_storefront_cms is locked when module.storefront_cms is OFF", () => {
    const result = resolveEffectiveAccess({
      version: 1,
      role: "admin_cs",
      overrides: {
        "module.storefront_cms": false,
        "action.manage_storefront_cms": true,
      },
    })
    expect(result.permissions["action.manage_storefront_cms"]).toBe(false)
  })

  test("admin_cs can be delegated full storefront CMS access via overrides", () => {
    const result = resolveEffectiveAccess({
      version: 1,
      role: "admin_cs",
      overrides: {
        "module.storefront_cms": true,
        "action.manage_storefront_cms": true,
      },
    })
    expect(result.permissions["module.storefront_cms"]).toBe(true)
    expect(result.permissions["action.manage_storefront_cms"]).toBe(true)
  })

  test("storefront CMS-only access lands on the hero slider CMS page", () => {
    const result = resolveEffectiveAccess({
      version: 1,
      role: "warehouse_staff",
      overrides: {
        "module.shipping": false,
        "module.inventory": false,
        "module.storefront_cms": true,
      },
    })
    expect(getDefaultLandingRoute(result)).toBe("/app/cms/hero-slider")
  })
})

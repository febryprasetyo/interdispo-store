import type {
  EffectiveAccessResult,
  InterdispoRole,
  ModulePermissionKey,
  PermissionKey,
  SensitiveActionKey,
  UserAccessMetadata,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export const ALL_MODULE_PERMISSION_KEYS: ModulePermissionKey[] = [
  "module.dashboard",
  "module.orders",
  "module.shipping",
  "module.returns",
  "module.products",
  "module.inventory",
  "module.customers",
  "module.promotions",
  "module.store_settings",
  "module.storefront_cms",
  "module.team_access",
]

export const SENSITIVE_ACTION_KEYS: SensitiveActionKey[] = [
  "action.approve_refund",
  "action.adjust_inventory",
  "action.export_csv",
  "action.dispatch_pickup",
  "action.manage_pricing_promo",
  "action.manage_master_akd",
  "action.manage_store_config",
  "action.manage_storefront_cms",
  "action.erase_customer_data",
  "action.adjust_points",
]

export const ALL_PERMISSION_KEYS: PermissionKey[] = [
  ...ALL_MODULE_PERMISSION_KEYS,
  ...SENSITIVE_ACTION_KEYS,
]

export const ROLE_LABELS: Record<InterdispoRole, string> = {
  super_admin: "Super Admin",
  admin_cs: "Admin CS & Order",
  warehouse_staff: "Staf Gudang",
}

export const ACTION_PARENT_MODULES: Record<
  SensitiveActionKey,
  ModulePermissionKey[]
> = {
  "action.approve_refund": ["module.returns", "module.orders"],
  "action.adjust_inventory": ["module.inventory"],
  "action.export_csv": [
    "module.dashboard",
    "module.orders",
    "module.inventory",
  ],
  "action.dispatch_pickup": ["module.shipping"],
  "action.manage_pricing_promo": ["module.promotions", "module.products"],
  "action.manage_master_akd": ["module.products"],
  "action.manage_store_config": ["module.store_settings"],
  "action.manage_storefront_cms": ["module.storefront_cms"],
  "action.erase_customer_data": ["module.customers"],
  "action.adjust_points": ["module.customers"],
}

function buildAllPermissions(defaultValue: boolean): Record<PermissionKey, boolean> {
  const result = {} as Record<PermissionKey, boolean>
  for (const key of ALL_PERMISSION_KEYS) {
    result[key] = defaultValue
  }
  return result
}

export const ROLE_PRESETS: Record<InterdispoRole, Record<PermissionKey, boolean>> = {
  super_admin: buildAllPermissions(true),
  admin_cs: {
    "module.dashboard": true,
    "module.orders": true,
    "module.shipping": false,
    "module.returns": true,
    "module.products": false,
    "module.inventory": false,
    "module.customers": true,
    "module.promotions": false,
    "module.store_settings": false,
    "module.storefront_cms": false,
    "module.team_access": false,
    "action.approve_refund": false,
    "action.adjust_inventory": false,
    "action.export_csv": false,
    "action.dispatch_pickup": false,
    "action.manage_pricing_promo": false,
    "action.manage_master_akd": false,
    "action.manage_store_config": false,
    "action.manage_storefront_cms": false,
    "action.erase_customer_data": false,
    "action.adjust_points": false,
  },
  warehouse_staff: {
    "module.dashboard": false,
    "module.orders": false,
    "module.shipping": true,
    "module.returns": false,
    "module.products": false,
    "module.inventory": true,
    "module.customers": false,
    "module.promotions": false,
    "module.store_settings": false,
    "module.storefront_cms": false,
    "module.team_access": false,
    "action.approve_refund": false,
    "action.adjust_inventory": true,
    "action.export_csv": false,
    "action.dispatch_pickup": true,
    "action.manage_pricing_promo": false,
    "action.manage_master_akd": false,
    "action.manage_store_config": false,
    "action.manage_storefront_cms": false,
    "action.erase_customer_data": false,
    "action.adjust_points": false,
  },
}

/**
 * Type guard verifying whether a raw string matches a supported Interdispo role.
 */
export function isValidRole(value: unknown): value is InterdispoRole {
  return (
    value === "super_admin" ||
    value === "admin_cs" ||
    value === "warehouse_staff"
  )
}

/**
 * Keeps only override entries that are valid boolean keys and differ from the role preset.
 */
export function normalizeOverrides(
  role: InterdispoRole,
  rawOverrides: Partial<Record<PermissionKey, unknown>> | null | undefined
): Partial<Record<PermissionKey, boolean>> {
  if (role === "super_admin" || !rawOverrides) {
    return {}
  }

  const preset = ROLE_PRESETS[role]
  const normalized: Partial<Record<PermissionKey, boolean>> = {}

  for (const key of ALL_PERMISSION_KEYS) {
    const val = rawOverrides[key]
    if (typeof val === "boolean" && val !== preset[key]) {
      normalized[key] = val
    }
  }

  return normalized
}

/**
 * Resolves effective permissions using: Effective = Override ?? RolePreset,
 * enforcing super_admin full-access lock and parent-child module dependencies.
 */
export function resolveEffectiveAccess(
  access: Partial<UserAccessMetadata> | null | undefined
): EffectiveAccessResult {
  const role: InterdispoRole = isValidRole(access?.role)
    ? access.role
    : "admin_cs"

  if (role === "super_admin") {
    return {
      role: "super_admin",
      isSuperAdmin: true,
      permissions: buildAllPermissions(true),
      overrides: {},
      hasCustomOverrides: false,
    }
  }

  const preset = ROLE_PRESETS[role]
  const permissions = { ...preset }
  const normalizedOverrides = normalizeOverrides(role, access?.overrides)

  for (const key of ALL_PERMISSION_KEYS) {
    const overrideVal = normalizedOverrides[key]
    if (typeof overrideVal === "boolean") {
      permissions[key] = overrideVal
    }
  }

  for (const actionKey of SENSITIVE_ACTION_KEYS) {
    const parents = ACTION_PARENT_MODULES[actionKey]
    const anyParentEnabled = parents.some((parentKey) => permissions[parentKey])
    if (!anyParentEnabled) {
      permissions[actionKey] = false
    }
  }

  return {
    role,
    isSuperAdmin: false,
    permissions,
    overrides: normalizedOverrides,
    hasCustomOverrides: Object.keys(normalizedOverrides).length > 0,
  }
}

const LANDING_ROUTE_PRIORITY: Array<{
  permission: ModulePermissionKey
  route: string
}> = [
  { permission: "module.dashboard", route: "/app/overview" },
  { permission: "module.orders", route: "/app/orders" },
  { permission: "module.shipping", route: "/app/shipping" },
  { permission: "module.inventory", route: "/app/inventory" },
  { permission: "module.returns", route: "/app/returns" },
  { permission: "module.products", route: "/app/catalog-products" },
  { permission: "module.customers", route: "/app/customers" },
  { permission: "module.promotions", route: "/app/promotions" },
  { permission: "module.store_settings", route: "/app/settings/store" },
  { permission: "module.storefront_cms", route: "/app/cms/hero-slider" },
  { permission: "module.team_access", route: "/app/settings/team-access" },
]

/**
 * Returns the highest-priority landing route enabled for the resolved access.
 */
export function getDefaultLandingRoute(access: EffectiveAccessResult): string {
  for (const candidate of LANDING_ROUTE_PRIORITY) {
    if (access.permissions[candidate.permission]) {
      return candidate.route
    }
  }
  return "/app/orders"
}

/**
 * Computes human-readable access changes between two effective access states.
 */
export function computeAccessDiff(
  previous: EffectiveAccessResult | null,
  next: EffectiveAccessResult
): string[] {
  const changes: string[] = []
  if (!previous) {
    changes.push(`Role ditetapkan ke ${ROLE_LABELS[next.role]}`)
    return changes
  }
  if (previous.role !== next.role) {
    changes.push(
      `Role: ${ROLE_LABELS[previous.role]} -> ${ROLE_LABELS[next.role]}`
    )
  }
  for (const key of ALL_PERMISSION_KEYS) {
    if (previous.permissions[key] !== next.permissions[key]) {
      changes.push(
        `${key}: ${previous.permissions[key] ? "ON" : "OFF"} -> ${next.permissions[key] ? "ON" : "OFF"}`
      )
    }
  }
  return changes
}

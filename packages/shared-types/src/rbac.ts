export type InterdispoRole = "super_admin" | "admin_cs" | "warehouse_staff"

export type ModulePermissionKey =
  | "module.dashboard"
  | "module.orders"
  | "module.shipping"
  | "module.returns"
  | "module.products"
  | "module.inventory"
  | "module.customers"
  | "module.promotions"
  | "module.store_settings"
  | "module.storefront_cms"
  | "module.team_access"

export type SensitiveActionKey =
  | "action.approve_refund"
  | "action.adjust_inventory"
  | "action.export_csv"
  | "action.dispatch_pickup"
  | "action.manage_pricing_promo"
  | "action.manage_master_akd"
  | "action.manage_store_config"
  | "action.manage_storefront_cms"
  | "action.erase_customer_data"
  | "action.adjust_points"

export type PermissionKey = ModulePermissionKey | SensitiveActionKey

export interface UserAccessMetadata {
  version: 1
  role: InterdispoRole
  overrides: Partial<Record<PermissionKey, boolean>>
  updated_at?: string
  updated_by?: string
}

export interface EffectiveAccessResult {
  role: InterdispoRole
  isSuperAdmin: boolean
  permissions: Record<PermissionKey, boolean>
  overrides: Partial<Record<PermissionKey, boolean>>
  hasCustomOverrides: boolean
}

export interface RbacMeResponse {
  user_id: string
  email: string
  first_name: string | null
  last_name: string | null
  access: EffectiveAccessResult
}

export interface RbacUserRecord {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  access: EffectiveAccessResult
  updated_at: string | null
}

export interface RbacAuditLogRecord {
  id: string
  actor_user_id: string
  actor_email: string
  target_user_id: string
  target_email: string
  previous_access: UserAccessMetadata | null
  next_access: UserAccessMetadata
  reason: string
  ip_address: string | null
  created_at: string
}

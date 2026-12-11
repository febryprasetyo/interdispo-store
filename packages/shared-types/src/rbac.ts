/** Built-in roles (cannot be deleted). Super Admin always has full access. */
export type SystemRoleKey = "super_admin" | "admin_cs" | "warehouse_staff"

/** Role key: a system role or a custom role created by Super Admin (slug, e.g. "finance_staff"). */
export type InterdispoRole = string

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
  /** Display name of the role (custom roles included). */
  roleLabel: string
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
  account: AdminAccountState
  created_at: string | null
  updated_at: string | null
}

/** A role (system or custom) with its permission preset, for the "Role & Hak Akses" tab. */
export interface RbacRoleRecord {
  key: InterdispoRole
  name: string
  description: string | null
  is_system: boolean
  is_super_admin: boolean
  permissions: Record<PermissionKey, boolean>
  user_count: number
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
  event_type?: RbacAuditEventType
  created_at: string
}

/** Siklus hidup akun staf Admin (disimpan di user.metadata.interdispo_account). */
export type AdminAccountStatus = "pending_activation" | "active" | "disabled"

export interface AdminAccountState {
  status: AdminAccountStatus
  created_at?: string | null
  created_by?: string | null
  activated_at?: string | null
  password_changed_at?: string | null
  disabled_at?: string | null
  disabled_by?: string | null
  disabled_reason?: string | null
  /** Status sebelum dinonaktifkan, dipulihkan saat akun diaktifkan kembali. */
  status_before_disable?: Exclude<AdminAccountStatus, "disabled"> | null
}

export type RbacAuditEventType =
  | "access_change"
  | "account_created"
  | "account_activated"
  | "account_disabled"
  | "account_enabled"
  | "password_reset"
  | "password_changed"
  | "account_deleted"
  | "profile_updated"
  | "role_created"
  | "role_updated"
  | "role_deleted"

/** Respons setelah Super Admin membuat akun atau mereset kata sandi staf. */
export interface AdminCredentialIssueResponse {
  user: RbacUserRecord
  temporary_password: string
  activation_url: string
  activation_expires_at: string
  email_sent: boolean
  email_error: string | null
}

/** Informasi publik token aktivasi (ditampilkan di halaman aktivasi akun). */
export interface AdminActivationTokenInfo {
  email: string
  first_name: string | null
  purpose: "activation" | "reset"
  expires_at: string
}

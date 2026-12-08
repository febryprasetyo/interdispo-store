import type { ReturnClaimRecord } from "./unification.js"

export type CustomerAccountStatus = "active" | "suspended"
export type AdminCustomerSegmentFilter = "all" | "member" | "guest" | "suspended"

export interface AdminCustomerGroupRef {
  id: string
  name: string
}

export interface AdminCustomerListItem {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  full_name: string
  phone: string | null
  whatsapp_e164: string | null
  has_account: boolean
  account_status: CustomerAccountStatus
  groups: AdminCustomerGroupRef[]
  orders_count: number
  paid_orders_count: number
  total_spent: number
  addresses_count: number
  last_order_at: string | null
  created_at: string
}

export interface AdminCustomerCounts {
  all: number
  members: number
  guests: number
  suspended: number
  active_30d: number
}

export interface AdminCustomersListResponse {
  customers: AdminCustomerListItem[]
  counts: AdminCustomerCounts
  groups: AdminCustomerGroupRef[]
  total: number
}

export interface AdminCustomerOrderSummary {
  order_id: string
  display_id: string
  order_status: string
  payment_status: string
  shipping_status: string
  gross_amount: number
  item_count: number
  courier_name: string | null
  waybill_id: string | null
  created_at: string
}

export interface AdminCustomerAddressItem {
  id: string
  label: string
  recipient_name: string
  phone: string
  street_address: string
  area_id: string | null
  district: string | null
  city: string
  province: string
  postal_code: string
  pinpoint_note: string | null
  is_default: boolean
}

export interface AdminCustomerDetailPayload extends AdminCustomerListItem {
  company_name: string | null
  admin_notes: string | null
  suspended_at: string | null
  suspended_reason: string | null
  available_groups: AdminCustomerGroupRef[]
  addresses: AdminCustomerAddressItem[]
  orders: AdminCustomerOrderSummary[]
  return_claims: ReturnClaimRecord[]
  return_claims_count: number
}

export interface AdminCustomerUpdateInput {
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
  admin_notes?: string | null
  account_status?: CustomerAccountStatus
  suspended_reason?: string | null
  group_ids?: string[]
}

export interface CustomerChangePasswordInput {
  currentPassword: string
  newPassword: string
}

export interface ForgotPasswordRequestInput {
  email: string
}

export interface ResetPasswordInput {
  token: string
  newPassword: string
}

export interface CustomerEligibleReturnOrder {
  order_id: string
  display_id: string
  delivered_at: string
  return_deadline_at: string
  items: Array<{ sku: string; title: string; quantity: number }>
}

export interface CustomerAccountReturnsResponse {
  claims: ReturnClaimRecord[]
  eligible_orders: CustomerEligibleReturnOrder[]
}

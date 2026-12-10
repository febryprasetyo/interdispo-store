export interface CustomerGroupMember {
  id: string
  email?: string | null
  first_name?: string | null
  last_name?: string | null
  company_name?: string | null
  phone?: string | null
  has_account?: boolean
}

export interface CustomerGroupRecord {
  id: string
  name: string
  metadata?: Record<string, unknown> | null
  customers?: CustomerGroupMember[]
  created_at?: string
  updated_at?: string
}

export interface CustomerGroupListResponse {
  customer_groups: CustomerGroupRecord[]
  count: number
  offset: number
  limit: number
}

export interface CustomerGroupDetailResponse {
  customer_group: CustomerGroupRecord
}

export interface CustomerGroupMutationInput {
  name: string
  metadata?: Record<string, unknown> | null
}

export interface CustomerSearchCandidate {
  id: string
  full_name: string
  email: string | null
  phone: string | null
  whatsapp_e164: string | null
  has_account: boolean
}

export interface CustomerGroupKpiSummary {
  totalGroups: number
  totalMembers: number
  activeGroups: number
  emptyGroups: number
}

export function formatMemberName(member: CustomerGroupMember): string {
  const parts = [member.first_name, member.last_name].filter(
    (part): part is string => typeof part === "string" && part.trim().length > 0
  )
  if (parts.length > 0) return parts.join(" ")
  if (member.company_name && member.company_name.trim()) return member.company_name.trim()
  if (member.email && member.email.trim()) return member.email.trim()
  return member.id
}

export function getGroupDescription(group: CustomerGroupRecord | null | undefined): string {
  const meta = group?.metadata
  if (!meta || typeof meta !== "object") return ""
  const desc = meta.description ?? meta.notes
  return typeof desc === "string" ? desc.trim() : ""
}

export function getGroupMemberCount(group: CustomerGroupRecord): number {
  return Array.isArray(group.customers) ? group.customers.length : 0
}

import { rbacFetch } from "../../lib/admin-access"
import type {
  CustomerGroupDetailResponse,
  CustomerGroupListResponse,
  CustomerGroupMutationInput,
  CustomerGroupRecord,
  CustomerSearchCandidate,
} from "./types"

const GROUP_FIELDS = "id,name,metadata,created_at,updated_at,*customers"

async function parseJson<T>(res: Response, fallbackMessage: string): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok) {
    throw new Error(data.message ?? fallbackMessage)
  }
  return data
}

export interface ListCustomerGroupsParams {
  q?: string
  limit?: number
  offset?: number
}

export async function listCustomerGroupsApi(
  params: ListCustomerGroupsParams = {}
): Promise<CustomerGroupListResponse> {
  const qs = new URLSearchParams()
  qs.set("fields", GROUP_FIELDS)
  if (params.q && params.q.trim()) qs.set("q", params.q.trim())
  if (typeof params.limit === "number") qs.set("limit", String(params.limit))
  if (typeof params.offset === "number") qs.set("offset", String(params.offset))

  const res = await rbacFetch(`/admin/customer-groups?${qs.toString()}`)
  const data = await parseJson<Partial<CustomerGroupListResponse>>(
    res,
    "Gagal memuat daftar grup pelanggan."
  )
  return {
    customer_groups: Array.isArray(data.customer_groups) ? data.customer_groups : [],
    count: typeof data.count === "number" ? data.count : 0,
    offset: typeof data.offset === "number" ? data.offset : params.offset ?? 0,
    limit: typeof data.limit === "number" ? data.limit : params.limit ?? 20,
  }
}

export async function getCustomerGroupApi(id: string): Promise<CustomerGroupRecord> {
  const qs = new URLSearchParams({ fields: GROUP_FIELDS })
  const res = await rbacFetch(
    `/admin/customer-groups/${encodeURIComponent(id)}?${qs.toString()}`
  )
  const data = await parseJson<Partial<CustomerGroupDetailResponse>>(
    res,
    "Gagal memuat detail grup pelanggan."
  )
  if (!data.customer_group) {
    throw new Error("Data grup pelanggan tidak ditemukan.")
  }
  return data.customer_group
}

export async function createCustomerGroupApi(
  input: CustomerGroupMutationInput
): Promise<CustomerGroupRecord> {
  const res = await rbacFetch("/admin/customer-groups", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const data = await parseJson<Partial<CustomerGroupDetailResponse>>(
    res,
    "Gagal membuat grup pelanggan baru."
  )
  if (!data.customer_group) {
    throw new Error("Respon pembuatan grup pelanggan tidak lengkap.")
  }
  return data.customer_group
}

export async function updateCustomerGroupApi(
  id: string,
  input: CustomerGroupMutationInput
): Promise<CustomerGroupRecord> {
  const res = await rbacFetch(`/admin/customer-groups/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const data = await parseJson<Partial<CustomerGroupDetailResponse>>(
    res,
    "Gagal memperbarui grup pelanggan."
  )
  if (!data.customer_group) {
    throw new Error("Respon pembaruan grup pelanggan tidak lengkap.")
  }
  return data.customer_group
}

export async function deleteCustomerGroupApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/customer-groups/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  await parseJson<Record<string, unknown>>(res, "Gagal menghapus grup pelanggan.")
}

export async function manageCustomerGroupMembersApi(
  id: string,
  payload: { add?: string[]; remove?: string[] }
): Promise<CustomerGroupRecord> {
  const res = await rbacFetch(
    `/admin/customer-groups/${encodeURIComponent(id)}/customers`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  )
  const data = await parseJson<Partial<CustomerGroupDetailResponse>>(
    res,
    "Gagal memperbarui anggota grup pelanggan."
  )
  if (data.customer_group) {
    return data.customer_group
  }
  return getCustomerGroupApi(id)
}

export async function searchCustomersForGroupApi(
  q: string,
  limit = 25
): Promise<CustomerSearchCandidate[]> {
  const qs = new URLSearchParams()
  if (q.trim()) qs.set("q", q.trim())
  qs.set("limit", String(limit))
  qs.set("offset", "0")

  const res = await rbacFetch(`/admin/interdispo/customers?${qs.toString()}`)
  const data = await parseJson<{ customers?: CustomerSearchCandidate[] }>(
    res,
    "Gagal mencari daftar pelanggan."
  )
  return Array.isArray(data.customers) ? data.customers : []
}

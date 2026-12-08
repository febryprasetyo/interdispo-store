import type {
  AdminCustomerDetailPayload,
  AdminCustomerUpdateInput,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { rbacFetch } from "../../lib/admin-access"

/** Fetch full customer detail payload including groups, addresses, orders, and return claims. */
export async function fetchCustomerDetailApi(
  customerId: string
): Promise<AdminCustomerDetailPayload> {
  const res = await rbacFetch(`/admin/interdispo/customers/${encodeURIComponent(customerId)}`)
  const data = (await res.json().catch(() => ({}))) as {
    customer?: AdminCustomerDetailPayload
    message?: string
  }
  if (!res.ok || !data.customer) {
    throw new Error(data.message ?? "Gagal memuat detail pelanggan.")
  }
  return data.customer
}

/** Update customer profile fields, internal notes, account status, or group memberships. */
export async function patchCustomerApi(
  customerId: string,
  payload: AdminCustomerUpdateInput
): Promise<AdminCustomerDetailPayload> {
  const res = await rbacFetch(`/admin/interdispo/customers/${encodeURIComponent(customerId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = (await res.json().catch(() => ({}))) as {
    customer?: AdminCustomerDetailPayload
    message?: string
  }
  if (!res.ok || !data.customer) {
    throw new Error(data.message ?? "Gagal memperbarui data pelanggan.")
  }
  return data.customer
}

/** Trigger a single-use password reset link email for an active member customer. */
export async function triggerCustomerResetPasswordApi(
  customerId: string
): Promise<{ message?: string }> {
  const res = await rbacFetch(
    `/admin/interdispo/customers/${encodeURIComponent(customerId)}/reset-password`,
    { method: "POST" }
  )
  const data = (await res.json().catch(() => ({}))) as { message?: string }
  if (!res.ok) {
    throw new Error(data.message ?? "Gagal mengirim tautan reset kata sandi.")
  }
  return data
}

/** Download filtered customers CSV using RBAC-authorized endpoint. */
export async function downloadCustomersCsvApi(queryString: string): Promise<void> {
  const res = await rbacFetch(
    `/admin/interdispo/customers/export${queryString ? `?${queryString}` : ""}`
  )
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { message?: string }
    throw new Error(errBody.message ?? "Gagal mengekspor data pelanggan ke CSV.")
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `pelanggan-interdispo-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export interface CustomerErasureResult {
  customer_id: string
  erased_at: string
  counts: Record<string, number>
  media: { deleted: number; skipped: number; failed: number }
}

/** Anonymise a customer's personal data (UU PDP erasure request). Cannot be undone. */
export async function eraseCustomerDataApi(
  customerId: string,
  payload: { confirmEmail: string; reason: string }
): Promise<CustomerErasureResult> {
  const res = await rbacFetch(
    `/admin/interdispo/customers/${encodeURIComponent(customerId)}/anonymize`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  )
  const data = (await res.json().catch(() => ({}))) as Partial<CustomerErasureResult> & {
    message?: string
  }
  if (!res.ok || !data.customer_id) {
    throw new Error(data.message ?? "Gagal menghapus data pribadi pelanggan.")
  }
  return data as CustomerErasureResult
}

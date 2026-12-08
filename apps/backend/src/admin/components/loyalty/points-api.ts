import type {
  AdminCustomerPoints,
  AdminPointsAdjustInput,
  LoyaltyOverview,
  PointsHistoryPage,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { rbacFetch } from "../../lib/admin-access"

async function readJson<T>(res: Response, fallback: string): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok) throw new Error(data.message ?? fallback)
  return data
}

const customerBase = (customerId: string) =>
  `/admin/interdispo/customers/${encodeURIComponent(customerId)}/points`

/** Balance, pending and lifetime totals of one customer. */
export async function fetchCustomerPointsApi(customerId: string): Promise<AdminCustomerPoints> {
  const res = await rbacFetch(customerBase(customerId))
  const data = await readJson<{ points: AdminCustomerPoints }>(res, "Gagal memuat saldo poin.")
  return data.points
}

/** Newest-first ledger page with the author of each entry. */
export async function fetchCustomerPointsHistoryApi(
  customerId: string,
  offset: number,
  limit = 10
): Promise<PointsHistoryPage> {
  const res = await rbacFetch(`${customerBase(customerId)}/history?limit=${limit}&offset=${offset}`)
  return readJson<PointsHistoryPage>(res, "Gagal memuat riwayat poin.")
}

/** Manual correction; returns the new balance. */
export async function adjustCustomerPointsApi(
  customerId: string,
  input: AdminPointsAdjustInput
): Promise<AdminCustomerPoints> {
  const res = await rbacFetch(`${customerBase(customerId)}/adjust`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const data = await readJson<{ points: AdminCustomerPoints }>(res, "Gagal menyimpan koreksi poin.")
  return data.points
}

/** Program KPIs for the customers page. */
export async function fetchLoyaltyOverviewApi(): Promise<LoyaltyOverview> {
  const res = await rbacFetch("/admin/interdispo/loyalty/overview")
  const data = await readJson<{ overview: LoyaltyOverview }>(res, "Gagal memuat ringkasan program poin.")
  return data.overview
}

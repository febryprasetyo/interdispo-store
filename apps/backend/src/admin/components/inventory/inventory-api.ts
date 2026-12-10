import { rbacFetch } from "../../lib/admin-access"
import type {
  CreateInventoryItemInput,
  CreateLocationLevelInput,
  CreateReservationInput,
  InventoryItemRecord,
  ReservationRecord,
  StockLocationOption,
  UpdateInventoryItemInput,
  UpdateLocationLevelInput,
  UpdateReservationInput,
} from "./types"

export interface ListInventoryItemsParams {
  limit?: number
  offset?: number
  q?: string
}

export interface ListInventoryItemsResponse {
  inventory_items: InventoryItemRecord[]
  count: number
  offset: number
  limit: number
}

export interface ListStockLocationsResponse {
  stock_locations: StockLocationOption[]
  count: number
}

export interface ListReservationsParams {
  limit?: number
  offset?: number
  inventory_item_id?: string
  location_id?: string
}

export interface ListReservationsResponse {
  reservations: ReservationRecord[]
  count: number
  offset: number
  limit: number
}

async function parseErrorMessage(
  res: Response,
  fallback: string
): Promise<string> {
  const body = (await res.json().catch(() => ({}))) as { message?: string }
  if (typeof body.message === "string" && body.message.trim().length > 0) {
    return body.message
  }
  return `${fallback} (${res.status})`
}

export async function listInventoryItemsApi(
  params: ListInventoryItemsParams = {}
): Promise<ListInventoryItemsResponse> {
  const qs = new URLSearchParams()
  if (typeof params.limit === "number") qs.set("limit", String(params.limit))
  if (typeof params.offset === "number") qs.set("offset", String(params.offset))
  if (params.q?.trim()) qs.set("q", params.q.trim())

  const query = qs.toString()
  const res = await rbacFetch(`/admin/inventory-items${query ? `?${query}` : ""}`)
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal memuat daftar SKU inventaris"))
  }
  const data = (await res.json()) as Partial<ListInventoryItemsResponse>
  const items = Array.isArray(data.inventory_items) ? data.inventory_items : []
  return {
    inventory_items: items,
    count: typeof data.count === "number" ? data.count : items.length,
    offset: typeof data.offset === "number" ? data.offset : (params.offset ?? 0),
    limit: typeof data.limit === "number" ? data.limit : (params.limit ?? items.length),
  }
}

export async function getInventoryItemApi(
  id: string
): Promise<InventoryItemRecord> {
  const res = await rbacFetch(`/admin/inventory-items/${encodeURIComponent(id)}`)
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal memuat detail SKU inventaris"))
  }
  const data = (await res.json()) as { inventory_item?: InventoryItemRecord }
  if (!data.inventory_item) {
    throw new Error("Data SKU inventaris tidak ditemukan.")
  }
  return data.inventory_item
}

export async function createInventoryItemApi(
  payload: CreateInventoryItemInput
): Promise<InventoryItemRecord> {
  const res = await rbacFetch("/admin/inventory-items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal menambahkan SKU inventaris"))
  }
  const data = (await res.json()) as { inventory_item?: InventoryItemRecord }
  if (!data.inventory_item) {
    throw new Error("Respons penambahan SKU tidak valid.")
  }
  return data.inventory_item
}

export async function updateInventoryItemApi(
  id: string,
  payload: UpdateInventoryItemInput
): Promise<InventoryItemRecord> {
  const res = await rbacFetch(`/admin/inventory-items/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal memperbarui data SKU inventaris"))
  }
  const data = (await res.json()) as { inventory_item?: InventoryItemRecord }
  if (!data.inventory_item) {
    throw new Error("Respons pembaruan SKU tidak valid.")
  }
  return data.inventory_item
}

export async function deleteInventoryItemApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/inventory-items/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal menghapus SKU inventaris"))
  }
}

export async function createLocationLevelApi(
  inventoryItemId: string,
  payload: CreateLocationLevelInput
): Promise<InventoryItemRecord> {
  const res = await rbacFetch(
    `/admin/inventory-items/${encodeURIComponent(inventoryItemId)}/location-levels`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  )
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal menambahkan lokasi gudang ke SKU"))
  }
  const data = (await res.json()) as { inventory_item?: InventoryItemRecord }
  if (!data.inventory_item) {
    throw new Error("Respons penambahan lokasi gudang tidak valid.")
  }
  return data.inventory_item
}

export async function updateLocationLevelApi(
  inventoryItemId: string,
  locationId: string,
  payload: UpdateLocationLevelInput
): Promise<InventoryItemRecord> {
  const res = await rbacFetch(
    `/admin/inventory-items/${encodeURIComponent(inventoryItemId)}/location-levels/${encodeURIComponent(locationId)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  )
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal memperbarui jumlah stok lokasi"))
  }
  const data = (await res.json()) as { inventory_item?: InventoryItemRecord }
  if (!data.inventory_item) {
    throw new Error("Respons pembaruan stok lokasi tidak valid.")
  }
  return data.inventory_item
}

export async function deleteLocationLevelApi(
  inventoryItemId: string,
  locationId: string
): Promise<void> {
  const res = await rbacFetch(
    `/admin/inventory-items/${encodeURIComponent(inventoryItemId)}/location-levels/${encodeURIComponent(locationId)}`,
    {
      method: "DELETE",
    }
  )
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal menghapus lokasi gudang dari SKU"))
  }
}

export async function listStockLocationsApi(
  limit = 100
): Promise<ListStockLocationsResponse> {
  const qs = new URLSearchParams({ limit: String(limit) })
  const res = await rbacFetch(`/admin/stock-locations?${qs.toString()}`)
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal memuat daftar lokasi gudang"))
  }
  const data = (await res.json()) as Partial<ListStockLocationsResponse>
  const locations = Array.isArray(data.stock_locations) ? data.stock_locations : []
  return {
    stock_locations: locations,
    count: typeof data.count === "number" ? data.count : locations.length,
  }
}

export async function listReservationsApi(
  params: ListReservationsParams = {}
): Promise<ListReservationsResponse> {
  const qs = new URLSearchParams()
  if (typeof params.limit === "number") qs.set("limit", String(params.limit))
  if (typeof params.offset === "number") qs.set("offset", String(params.offset))
  if (params.inventory_item_id?.trim()) {
    qs.set("inventory_item_id", params.inventory_item_id.trim())
  }
  if (params.location_id?.trim()) {
    qs.set("location_id", params.location_id.trim())
  }

  const query = qs.toString()
  const res = await rbacFetch(`/admin/reservations${query ? `?${query}` : ""}`)
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal memuat daftar reservasi stok"))
  }
  const data = (await res.json()) as Partial<ListReservationsResponse>
  const reservations = Array.isArray(data.reservations) ? data.reservations : []
  return {
    reservations,
    count: typeof data.count === "number" ? data.count : reservations.length,
    offset: typeof data.offset === "number" ? data.offset : (params.offset ?? 0),
    limit: typeof data.limit === "number" ? data.limit : (params.limit ?? reservations.length),
  }
}

export async function createReservationApi(
  payload: CreateReservationInput
): Promise<ReservationRecord> {
  const res = await rbacFetch("/admin/reservations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal membuat reservasi stok"))
  }
  const data = (await res.json()) as { reservation?: ReservationRecord }
  if (!data.reservation) {
    throw new Error("Respons pembuatan reservasi tidak valid.")
  }
  return data.reservation
}

export async function updateReservationApi(
  id: string,
  payload: UpdateReservationInput
): Promise<ReservationRecord> {
  const res = await rbacFetch(`/admin/reservations/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal memperbarui reservasi stok"))
  }
  const data = (await res.json()) as { reservation?: ReservationRecord }
  if (!data.reservation) {
    throw new Error("Respons pembaruan reservasi tidak valid.")
  }
  return data.reservation
}

export async function deleteReservationApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/reservations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "Gagal menghapus reservasi stok"))
  }
}

import { rbacFetch } from "../../lib/admin-access"
import type {
  DraftOrderEditItemInput,
  DraftOrderEditUpdateItemInput,
  DraftOrderItem,
  DraftOrderPreviewRecord,
} from "./types"

const toNumber = (val: unknown): number => {
  const num = Number(val)
  return Number.isFinite(num) ? num : 0
}

function normalizePreviewItem(raw: Record<string, unknown>): DraftOrderItem {
  const quantity = toNumber(raw.quantity)
  const unitPrice = toNumber(raw.unit_price)
  const subtotal = raw.subtotal !== undefined ? toNumber(raw.subtotal) : quantity * unitPrice
  const total = raw.total !== undefined ? toNumber(raw.total) : subtotal
  const variant = (raw.variant ?? null) as DraftOrderItem["variant"]

  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? variant?.product?.title ?? "Item Produk"),
    subtitle: typeof raw.subtitle === "string" ? raw.subtitle : null,
    thumbnail:
      typeof raw.thumbnail === "string"
        ? raw.thumbnail
        : variant?.product?.thumbnail ?? null,
    variant_id:
      typeof raw.variant_id === "string"
        ? raw.variant_id
        : variant?.id ?? null,
    variant_title:
      typeof raw.variant_title === "string"
        ? raw.variant_title
        : variant?.title ?? null,
    variant_sku:
      typeof raw.variant_sku === "string"
        ? raw.variant_sku
        : variant?.sku ?? null,
    quantity,
    unit_price: unitPrice,
    subtotal,
    total,
    metadata: (raw.metadata as Record<string, unknown> | null) ?? null,
    variant,
  }
}

function normalizeDraftOrderPreview(raw: Record<string, unknown>): DraftOrderPreviewRecord {
  const items = Array.isArray(raw.items)
    ? raw.items.map((item) => normalizePreviewItem(item as Record<string, unknown>))
    : []
  return {
    id: String(raw.id ?? ""),
    items,
    subtotal: toNumber(raw.subtotal),
    discount_total: toNumber(raw.discount_total),
    shipping_total: toNumber(raw.shipping_total),
    tax_total: toNumber(raw.tax_total),
    total: toNumber(raw.total),
    order_change: (raw.order_change as DraftOrderPreviewRecord["order_change"]) ?? null,
  }
}

async function parseJsonOrEmpty<T>(res: Response): Promise<T> {
  return (await res.json().catch(() => ({}))) as T
}

/** Begin an edit session on a draft order via POST /admin/draft-orders/:id/edit. */
export async function beginDraftOrderEditApi(id: string): Promise<DraftOrderPreviewRecord | null> {
  const res = await rbacFetch(`/admin/draft-orders/${encodeURIComponent(id)}/edit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  })
  const payload = await parseJsonOrEmpty<{
    draft_order_preview?: Record<string, unknown>
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal memulai sesi edit item draf.")
  }

  return payload.draft_order_preview
    ? normalizeDraftOrderPreview(payload.draft_order_preview)
    : null
}

/** Add items to an active draft order edit session via POST /admin/draft-orders/:id/edit/items. */
export async function addDraftOrderEditItemsApi(
  id: string,
  items: DraftOrderEditItemInput[]
): Promise<DraftOrderPreviewRecord | null> {
  const res = await rbacFetch(`/admin/draft-orders/${encodeURIComponent(id)}/edit/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  })
  const payload = await parseJsonOrEmpty<{
    draft_order_preview?: Record<string, unknown>
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal menambahkan item ke draf pesanan.")
  }

  return payload.draft_order_preview
    ? normalizeDraftOrderPreview(payload.draft_order_preview)
    : null
}

/** Update an existing item in a draft order edit session via POST /admin/draft-orders/:id/edit/items/item/:item_id. */
export async function updateDraftOrderEditItemApi(
  id: string,
  itemId: string,
  input: DraftOrderEditUpdateItemInput
): Promise<DraftOrderPreviewRecord | null> {
  const res = await rbacFetch(
    `/admin/draft-orders/${encodeURIComponent(id)}/edit/items/item/${encodeURIComponent(itemId)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  )
  const payload = await parseJsonOrEmpty<{
    draft_order_preview?: Record<string, unknown>
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal memperbarui jumlah item draf.")
  }

  return payload.draft_order_preview
    ? normalizeDraftOrderPreview(payload.draft_order_preview)
    : null
}

/** Remove an existing item from a draft order edit session by setting quantity to 0. */
export async function removeDraftOrderEditItemApi(
  id: string,
  itemId: string
): Promise<DraftOrderPreviewRecord | null> {
  return updateDraftOrderEditItemApi(id, itemId, { quantity: 0 })
}

/** Confirm and persist an active draft order edit session via POST /admin/draft-orders/:id/edit/confirm. */
export async function confirmDraftOrderEditApi(id: string): Promise<DraftOrderPreviewRecord | null> {
  const res = await rbacFetch(`/admin/draft-orders/${encodeURIComponent(id)}/edit/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  })
  const payload = await parseJsonOrEmpty<{
    draft_order_preview?: Record<string, unknown>
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal menyimpan perubahan item draf pesanan.")
  }

  return payload.draft_order_preview
    ? normalizeDraftOrderPreview(payload.draft_order_preview)
    : null
}

/** Cancel an active draft order edit session via DELETE /admin/draft-orders/:id/edit. */
export async function cancelDraftOrderEditApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/draft-orders/${encodeURIComponent(id)}/edit`, {
    method: "DELETE",
  })
  const payload = await parseJsonOrEmpty<{ message?: string }>(res)
  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal membatalkan sesi edit draf pesanan.")
  }
}

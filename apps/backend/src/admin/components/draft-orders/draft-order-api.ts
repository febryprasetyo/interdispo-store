import { rbacFetch } from "../../lib/admin-access"
import {
  type CreateDraftOrderInput,
  type CustomerSearchOption,
  type DraftOrderItem,
  type DraftOrderListResult,
  type DraftOrderRecord,
  type ProductSearchOption,
  type ProductVariantOption,
  type RegionOption,
  type ShippingOptionItem,
  type UpdateDraftOrderInput,
  extractDraftNote,
  formatDraftDisplayId,
} from "./types"

export {
  addDraftOrderEditItemsApi,
  beginDraftOrderEditApi,
  cancelDraftOrderEditApi,
  confirmDraftOrderEditApi,
  removeDraftOrderEditItemApi,
  updateDraftOrderEditItemApi,
} from "./draft-order-edit-api"

const DRAFT_ORDER_LIST_FIELDS = [
  "id",
  "display_id",
  "status",
  "email",
  "customer_id",
  "region_id",
  "sales_channel_id",
  "currency_code",
  "created_at",
  "updated_at",
  "subtotal",
  "discount_total",
  "shipping_total",
  "tax_total",
  "total",
  "*items",
  "*items.variant",
  "*customer",
  "*shipping_address",
  "*summary",
  "metadata",
].join(",")

const DRAFT_ORDER_DETAIL_FIELDS = [
  "id",
  "display_id",
  "status",
  "email",
  "customer_id",
  "region_id",
  "sales_channel_id",
  "currency_code",
  "created_at",
  "updated_at",
  "subtotal",
  "discount_total",
  "shipping_total",
  "tax_total",
  "total",
  "*items",
  "*items.variant",
  "*items.variant.product",
  "*customer",
  "*shipping_address",
  "*billing_address",
  "*shipping_methods",
  "*summary",
  "metadata",
].join(",")

const toNumber = (val: unknown): number => {
  const num = Number(val)
  return Number.isFinite(num) ? num : 0
}

function normalizeDraftOrderItem(raw: Record<string, unknown>): DraftOrderItem {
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

function normalizeDraftOrder(raw: Record<string, unknown>): DraftOrderRecord {
  const id = String(raw.id ?? "")
  const displayIdRaw =
    raw.display_id !== undefined && raw.display_id !== null
      ? (raw.display_id as string | number)
      : null
  const items = Array.isArray(raw.items)
    ? raw.items.map((item) => normalizeDraftOrderItem(item as Record<string, unknown>))
    : []
  const summary = (raw.summary as DraftOrderRecord["summary"]) ?? null
  const metadata = (raw.metadata as Record<string, unknown> | null) ?? null
  const computedItemsSubtotal = items.reduce((sum, item) => sum + item.subtotal, 0)
  const subtotal =
    raw.subtotal !== undefined && raw.subtotal !== null
      ? toNumber(raw.subtotal)
      : computedItemsSubtotal
  const shippingTotal = toNumber(raw.shipping_total)
  const discountTotal = toNumber(raw.discount_total)
  const taxTotal = toNumber(raw.tax_total)
  const total =
    toNumber(raw.total) ||
    toNumber(summary?.current_order_total) ||
    Math.max(0, subtotal + shippingTotal + taxTotal - discountTotal)

  const customer = (raw.customer as DraftOrderRecord["customer"]) ?? null

  return {
    id,
    display_id: displayIdRaw,
    displayId: formatDraftDisplayId(displayIdRaw, id),
    status: typeof raw.status === "string" && raw.status ? raw.status : "open",
    email:
      typeof raw.email === "string" && raw.email.trim()
        ? raw.email.trim()
        : customer?.email ?? null,
    customer_id:
      typeof raw.customer_id === "string"
        ? raw.customer_id
        : customer?.id ?? null,
    region_id: typeof raw.region_id === "string" ? raw.region_id : null,
    sales_channel_id:
      typeof raw.sales_channel_id === "string" ? raw.sales_channel_id : null,
    currency_code: (typeof raw.currency_code === "string" ? raw.currency_code : "idr").toUpperCase(),
    created_at: typeof raw.created_at === "string" ? raw.created_at : null,
    updated_at: typeof raw.updated_at === "string" ? raw.updated_at : null,
    subtotal,
    discount_total: discountTotal,
    shipping_total: shippingTotal,
    tax_total: taxTotal,
    total,
    items,
    shipping_address: (raw.shipping_address as DraftOrderRecord["shipping_address"]) ?? null,
    billing_address: (raw.billing_address as DraftOrderRecord["billing_address"]) ?? null,
    customer,
    shipping_methods: Array.isArray(raw.shipping_methods)
      ? (raw.shipping_methods as DraftOrderRecord["shipping_methods"])
      : [],
    summary,
    metadata,
    note: extractDraftNote(metadata),
  }
}

async function parseJsonOrEmpty<T>(res: Response): Promise<T> {
  return (await res.json().catch(() => ({}))) as T
}

/** List draft orders via GET /admin/draft-orders with pagination and search. */
export async function listDraftOrdersApi(params: {
  limit?: number
  offset?: number
  q?: string
} = {}): Promise<DraftOrderListResult> {
  const qs = new URLSearchParams()
  qs.set("fields", DRAFT_ORDER_LIST_FIELDS)
  if (typeof params.limit === "number") qs.set("limit", String(params.limit))
  if (typeof params.offset === "number") qs.set("offset", String(params.offset))
  if (params.q && params.q.trim()) qs.set("q", params.q.trim())

  const res = await rbacFetch(`/admin/draft-orders?${qs.toString()}`)
  const payload = await parseJsonOrEmpty<{
    draft_orders?: Record<string, unknown>[]
    count?: number
    offset?: number
    limit?: number
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal memuat daftar draf pesanan.")
  }

  const list = Array.isArray(payload.draft_orders)
    ? payload.draft_orders.map(normalizeDraftOrder)
    : []

  return {
    draftOrders: list,
    count: typeof payload.count === "number" ? payload.count : list.length,
    offset: typeof payload.offset === "number" ? payload.offset : params.offset ?? 0,
    limit: typeof payload.limit === "number" ? payload.limit : params.limit ?? list.length,
  }
}

/** Fetch a single draft order with items, customer, addresses, shipping methods, and summary. */
export async function getDraftOrderApi(id: string): Promise<DraftOrderRecord> {
  const qs = new URLSearchParams({ fields: DRAFT_ORDER_DETAIL_FIELDS })
  const res = await rbacFetch(`/admin/draft-orders/${encodeURIComponent(id)}?${qs.toString()}`)
  const payload = await parseJsonOrEmpty<{
    draft_order?: Record<string, unknown>
    message?: string
  }>(res)

  if (!res.ok || !payload.draft_order) {
    throw new Error(payload.message ?? "Gagal memuat detail draf pesanan.")
  }

  return normalizeDraftOrder(payload.draft_order)
}

/** Create a new draft order via POST /admin/draft-orders. */
export async function createDraftOrderApi(
  input: CreateDraftOrderInput
): Promise<DraftOrderRecord> {
  const res = await rbacFetch("/admin/draft-orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const payload = await parseJsonOrEmpty<{
    draft_order?: Record<string, unknown>
    message?: string
  }>(res)

  if (!res.ok || !payload.draft_order) {
    throw new Error(payload.message ?? "Gagal membuat draf pesanan baru.")
  }

  return normalizeDraftOrder(payload.draft_order)
}

/** Update draft order email, customer, addresses, or metadata/notes via POST /admin/draft-orders/:id. */
export async function updateDraftOrderApi(
  id: string,
  input: UpdateDraftOrderInput
): Promise<DraftOrderRecord> {
  const res = await rbacFetch(`/admin/draft-orders/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const payload = await parseJsonOrEmpty<{
    draft_order?: Record<string, unknown>
    message?: string
  }>(res)

  if (!res.ok || !payload.draft_order) {
    throw new Error(payload.message ?? "Gagal memperbarui informasi draf pesanan.")
  }

  return normalizeDraftOrder(payload.draft_order)
}

/** Convert a draft order into an active order via POST /admin/draft-orders/:id/convert-to-order. */
export async function convertDraftOrderApi(id: string): Promise<{ orderId: string }> {
  const res = await rbacFetch(
    `/admin/draft-orders/${encodeURIComponent(id)}/convert-to-order`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }
  )
  const payload = await parseJsonOrEmpty<{
    order?: { id?: string }
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal mengonversi draf menjadi pesanan aktif.")
  }

  return { orderId: payload.order?.id ?? id }
}

/** Delete a draft order via DELETE /admin/draft-orders/:id. */
export async function deleteDraftOrderApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/draft-orders/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  const payload = await parseJsonOrEmpty<{ message?: string }>(res)
  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal menghapus draf pesanan.")
  }
}

/** Search catalog products and their variants for draft order item selection via GET /admin/products. */
export async function searchAdminProductsApi(
  q: string,
  limit = 15
): Promise<ProductSearchOption[]> {
  const qs = new URLSearchParams({
    limit: String(limit),
    fields: "id,title,thumbnail,*variants,*variants.prices",
  })
  if (q.trim()) qs.set("q", q.trim())

  const res = await rbacFetch(`/admin/products?${qs.toString()}`)
  const payload = await parseJsonOrEmpty<{
    products?: Array<{
      id: string
      title?: string
      thumbnail?: string | null
      variants?: Array<{
        id: string
        title?: string | null
        sku?: string | null
        inventory_quantity?: number | null
        prices?: Array<{ amount?: number; currency_code?: string }>
      }>
    }>
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal mencari produk katalog.")
  }

  return (Array.isArray(payload.products) ? payload.products : []).map((product) => {
    const variants: ProductVariantOption[] = (product.variants ?? []).map((v) => {
      const prices = Array.isArray(v.prices) ? v.prices : []
      const idrPrice = prices.find((p) => (p.currency_code ?? "").toLowerCase() === "idr") ?? prices[0]
      return {
        id: v.id,
        title: v.title?.trim() || "Varian Standar",
        sku: v.sku ?? null,
        unitPrice: toNumber(idrPrice?.amount),
        currencyCode: (idrPrice?.currency_code ?? "idr").toUpperCase(),
        inventoryQuantity: typeof v.inventory_quantity === "number" ? v.inventory_quantity : null,
      }
    })
    return {
      id: product.id,
      title: product.title?.trim() || "Produk Tanpa Nama",
      thumbnail: product.thumbnail ?? null,
      variants,
    }
  })
}

/** Search Interdispo customers via GET /admin/interdispo/customers. */
export async function searchInterdispoCustomersApi(
  q: string,
  limit = 15
): Promise<CustomerSearchOption[]> {
  const qs = new URLSearchParams({ limit: String(limit), offset: "0" })
  if (q.trim()) qs.set("q", q.trim())

  const res = await rbacFetch(`/admin/interdispo/customers?${qs.toString()}`)
  const payload = await parseJsonOrEmpty<{
    customers?: Array<{
      id: string
      email?: string | null
      first_name?: string | null
      last_name?: string | null
      full_name?: string | null
      phone?: string | null
    }>
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal mencari daftar pelanggan.")
  }

  return (Array.isArray(payload.customers) ? payload.customers : []).map((c) => {
    const name =
      c.full_name?.trim() ||
      [c.first_name, c.last_name].filter(Boolean).join(" ").trim() ||
      c.email ||
      "Pelanggan"
    return {
      id: c.id,
      email: c.email ?? "",
      name,
      phone: c.phone ?? null,
    }
  })
}

/** Fetch available regions via GET /admin/regions. */
export async function listRegionsApi(): Promise<RegionOption[]> {
  const res = await rbacFetch("/admin/regions?limit=50")
  const payload = await parseJsonOrEmpty<{
    regions?: Array<{
      id: string
      name?: string
      currency_code?: string
      countries?: Array<{ iso_2?: string; display_name?: string }>
    }>
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal memuat daftar wilayah & mata uang.")
  }

  return (Array.isArray(payload.regions) ? payload.regions : []).map((r) => ({
    id: r.id,
    name: r.name?.trim() || r.id,
    currency_code: (r.currency_code ?? "idr").toLowerCase(),
    countries: (r.countries ?? [])
      .filter((c): c is { iso_2: string; display_name?: string } => Boolean(c.iso_2))
      .map((c) => ({ iso_2: c.iso_2, display_name: c.display_name })),
  }))
}

/** Fetch shipping options via GET /admin/shipping-options. */
export async function listShippingOptionsApi(): Promise<ShippingOptionItem[]> {
  const res = await rbacFetch("/admin/shipping-options?limit=50")
  const payload = await parseJsonOrEmpty<{
    shipping_options?: Array<{
      id: string
      name?: string
      price_type?: string | null
      prices?: Array<{ amount?: number; currency_code?: string }>
    }>
    message?: string
  }>(res)

  if (!res.ok) {
    throw new Error(payload.message ?? "Gagal memuat opsi pengiriman.")
  }

  return (Array.isArray(payload.shipping_options) ? payload.shipping_options : []).map((opt) => {
    const prices = Array.isArray(opt.prices) ? opt.prices : []
    const idrPrice = prices.find((p) => (p.currency_code ?? "").toLowerCase() === "idr") ?? prices[0]
    return {
      id: opt.id,
      name: opt.name?.trim() || opt.id,
      amount: toNumber(idrPrice?.amount),
      price_type: opt.price_type ?? null,
    }
  })
}

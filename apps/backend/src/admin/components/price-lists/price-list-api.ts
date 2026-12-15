import { rbacFetch } from "../../lib/admin-access"
import type {
  PriceListDetailResponse,
  PriceListListResponse,
  PriceListMutationInput,
  PriceListRecord,
  PriceListStatusFilter,
  ProductVariantOption,
  VariantPriceCreateInput,
  VariantPriceUpdateInput,
} from "./types"

async function parseJson<T>(res: Response, fallbackMessage: string): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok) {
    throw new Error(data.message ?? fallbackMessage)
  }
  return data
}

export interface ListPriceListsParams {
  q?: string
  status?: PriceListStatusFilter
  limit?: number
  offset?: number
}

export async function listPriceListsApi(
  params: ListPriceListsParams = {}
): Promise<PriceListListResponse> {
  const qs = new URLSearchParams()
  if (params.q && params.q.trim()) qs.set("q", params.q.trim())
  if (params.status && params.status !== "all") {
    qs.append("status[]", params.status)
  }
  if (typeof params.limit === "number") qs.set("limit", String(params.limit))
  if (typeof params.offset === "number") qs.set("offset", String(params.offset))

  const res = await rbacFetch(`/admin/price-lists?${qs.toString()}`)
  const data = await parseJson<Partial<PriceListListResponse>>(
    res,
    "Gagal memuat daftar harga."
  )
  return {
    price_lists: Array.isArray(data.price_lists) ? data.price_lists : [],
    count: typeof data.count === "number" ? data.count : 0,
    offset: typeof data.offset === "number" ? data.offset : params.offset ?? 0,
    limit: typeof data.limit === "number" ? data.limit : params.limit ?? 20,
  }
}

export async function getPriceListApi(id: string): Promise<PriceListRecord> {
  const res = await rbacFetch(`/admin/price-lists/${encodeURIComponent(id)}`)
  const data = await parseJson<Partial<PriceListDetailResponse>>(
    res,
    "Gagal memuat detail daftar harga."
  )
  if (!data.price_list) {
    throw new Error("Data daftar harga tidak ditemukan.")
  }
  return data.price_list
}

export async function createPriceListApi(
  input: PriceListMutationInput
): Promise<PriceListRecord> {
  const res = await rbacFetch("/admin/price-lists", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const data = await parseJson<Partial<PriceListDetailResponse>>(
    res,
    "Gagal membuat daftar harga baru."
  )
  if (!data.price_list) {
    throw new Error("Respon pembuatan daftar harga tidak lengkap.")
  }
  return data.price_list
}

export async function updatePriceListApi(
  id: string,
  input: Partial<PriceListMutationInput>
): Promise<PriceListRecord> {
  const res = await rbacFetch(`/admin/price-lists/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const data = await parseJson<Partial<PriceListDetailResponse>>(
    res,
    "Gagal memperbarui daftar harga."
  )
  if (!data.price_list) {
    throw new Error("Respon pembaruan daftar harga tidak lengkap.")
  }
  return data.price_list
}

export async function deletePriceListApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/price-lists/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  await parseJson<Record<string, unknown>>(res, "Gagal menghapus daftar harga.")
}

export interface BatchPriceListPricesPayload {
  create?: VariantPriceCreateInput[]
  update?: VariantPriceUpdateInput[]
  delete?: string[]
}

export async function batchPriceListPricesApi(
  id: string,
  payload: BatchPriceListPricesPayload
): Promise<void> {
  const res = await rbacFetch(
    `/admin/price-lists/${encodeURIComponent(id)}/prices/batch`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  )
  await parseJson<Record<string, unknown>>(
    res,
    "Gagal memperbarui harga varian pada daftar harga."
  )
}

interface RawAdminProductVariant {
  id: string
  title?: string | null
  sku?: string | null
}

interface RawAdminProduct {
  id: string
  title?: string | null
  variants?: RawAdminProductVariant[]
}

export async function searchProductVariantsApi(
  q: string,
  limit = 50
): Promise<ProductVariantOption[]> {
  const qs = new URLSearchParams()
  qs.set("limit", String(limit))
  qs.set("fields", "id,title,*variants")
  if (q.trim()) qs.set("q", q.trim())

  const res = await rbacFetch(`/admin/products?${qs.toString()}`)
  const data = await parseJson<{ products?: RawAdminProduct[] }>(
    res,
    "Gagal mencari varian produk."
  )
  const products = Array.isArray(data.products) ? data.products : []
  const options: ProductVariantOption[] = []

  for (const product of products) {
    const productTitle = product.title?.trim() || "Produk Tanpa Nama"
    const variants = Array.isArray(product.variants) ? product.variants : []
    for (const variant of variants) {
      if (!variant?.id) continue
      options.push({
        variant_id: variant.id,
        product_id: product.id,
        product_title: productTitle,
        variant_title: variant.title?.trim() || "Varian Standar",
        sku: variant.sku ?? null,
      })
    }
  }
  return options
}

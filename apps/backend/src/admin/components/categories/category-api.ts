import { rbacFetch } from "../../lib/admin-access"
import type {
  CategoryProductItem,
  CreateCategoryInput,
  CreateCollectionInput,
  ProductCategoryRecord,
  ProductCollectionRecord,
  UpdateCategoryInput,
  UpdateCollectionInput,
} from "./types"

interface ApiErrorShape {
  message?: string
}

async function parseJsonOrThrow<T>(res: Response, fallbackMessage: string): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & ApiErrorShape
  if (!res.ok) {
    throw new Error(data.message ?? `${fallbackMessage} (HTTP ${res.status})`)
  }
  return data
}

const CATEGORY_FIELDS =
  "+products.id,+parent_category.id,+parent_category.name,+category_children.id,+category_children.name,+category_children.handle"

export async function listCategoriesApi(): Promise<ProductCategoryRecord[]> {
  const params = new URLSearchParams({
    limit: "200",
    fields: CATEGORY_FIELDS,
  })
  const res = await rbacFetch(`/admin/product-categories?${params.toString()}`)
  const data = await parseJsonOrThrow<{ product_categories?: ProductCategoryRecord[] }>(
    res,
    "Gagal memuat daftar kategori produk."
  )
  return Array.isArray(data.product_categories) ? data.product_categories : []
}

export async function getCategoryDetailApi(id: string): Promise<ProductCategoryRecord> {
  const params = new URLSearchParams({ fields: CATEGORY_FIELDS })
  const res = await rbacFetch(
    `/admin/product-categories/${encodeURIComponent(id)}?${params.toString()}`
  )
  const data = await parseJsonOrThrow<{ product_category?: ProductCategoryRecord }>(
    res,
    "Gagal memuat detail kategori produk."
  )
  if (!data.product_category) {
    throw new Error("Data kategori produk tidak ditemukan.")
  }
  return data.product_category
}

export async function createCategoryApi(
  payload: CreateCategoryInput
): Promise<ProductCategoryRecord> {
  const res = await rbacFetch("/admin/product-categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonOrThrow<{ product_category?: ProductCategoryRecord }>(
    res,
    "Gagal membuat kategori produk."
  )
  if (!data.product_category) {
    throw new Error("Respons pembuatan kategori tidak valid.")
  }
  return data.product_category
}

export async function updateCategoryApi(
  id: string,
  payload: UpdateCategoryInput
): Promise<ProductCategoryRecord> {
  const res = await rbacFetch(`/admin/product-categories/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonOrThrow<{ product_category?: ProductCategoryRecord }>(
    res,
    "Gagal memperbarui kategori produk."
  )
  if (!data.product_category) {
    throw new Error("Respons pembaruan kategori tidak valid.")
  }
  return data.product_category
}

export async function deleteCategoryApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/product-categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  await parseJsonOrThrow<Record<string, unknown>>(res, "Gagal menghapus kategori produk.")
}

export async function listCollectionsApi(): Promise<ProductCollectionRecord[]> {
  const params = new URLSearchParams({
    limit: "200",
    fields: "+products.id",
  })
  const res = await rbacFetch(`/admin/collections?${params.toString()}`)
  const data = await parseJsonOrThrow<{ collections?: ProductCollectionRecord[] }>(
    res,
    "Gagal memuat daftar koleksi produk."
  )
  return Array.isArray(data.collections) ? data.collections : []
}

export async function createCollectionApi(
  payload: CreateCollectionInput
): Promise<ProductCollectionRecord> {
  const res = await rbacFetch("/admin/collections", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonOrThrow<{ collection?: ProductCollectionRecord }>(
    res,
    "Gagal membuat koleksi produk."
  )
  if (!data.collection) {
    throw new Error("Respons pembuatan koleksi tidak valid.")
  }
  return data.collection
}

export async function updateCollectionApi(
  id: string,
  payload: UpdateCollectionInput
): Promise<ProductCollectionRecord> {
  const res = await rbacFetch(`/admin/collections/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonOrThrow<{ collection?: ProductCollectionRecord }>(
    res,
    "Gagal memperbarui koleksi produk."
  )
  if (!data.collection) {
    throw new Error("Respons pembaruan koleksi tidak valid.")
  }
  return data.collection
}

export async function deleteCollectionApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/collections/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  await parseJsonOrThrow<Record<string, unknown>>(res, "Gagal menghapus koleksi produk.")
}

export interface CategoryProductsResponse {
  products: CategoryProductItem[]
  count: number
}

export async function listCategoryProductsApi(
  categoryId: string,
  options: { limit?: number; offset?: number; q?: string } = {}
): Promise<CategoryProductsResponse> {
  const params = new URLSearchParams()
  params.append("category_id[]", categoryId)
  params.set("limit", String(options.limit ?? 20))
  params.set("offset", String(options.offset ?? 0))
  if (options.q?.trim()) {
    params.set("q", options.q.trim())
  }
  const res = await rbacFetch(`/admin/products?${params.toString()}`)
  const data = await parseJsonOrThrow<{
    products?: CategoryProductItem[]
    count?: number
  }>(res, "Gagal memuat daftar produk dalam kategori.")
  return {
    products: Array.isArray(data.products) ? data.products : [],
    count: typeof data.count === "number" ? data.count : 0,
  }
}

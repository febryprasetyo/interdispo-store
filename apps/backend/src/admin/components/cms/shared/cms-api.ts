import type {
  BestSellersConfig,
  CmsArticleListResponse,
  CmsArticleRecord,
  CmsArticleUpsertPayload,
  CmsOverviewResponse,
  CmsSectionConfigMap,
  CmsSectionKey,
  CmsSectionRecord,
  EdukasiSettingsConfig,
  StaticPageRecord,
  StaticPageUpsertPayload,
  StoreBrandingPoliciesConfig,
  StoreConfigPayload,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { rbacFetch } from "../../../lib/admin-access"

export const CMS_UPLOAD_MAX_BYTES = 5 * 1024 * 1024
export const CMS_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"]

export interface CmsLookupCategory {
  id: string
  slug: string
  name: string
  skuCount: number
  variantCount: number
  iconName: string
  accentColor: string
}

export interface CmsLookupProduct {
  id: string
  title: string
  sku: string
  imageUrl: string
  price: number
  originalPrice: number | null
  discountPercent: number | null
  categorySlug: string
  categoryName: string
  stock: number
  slug: string
  kemasanUnit: string
  permitType: "AKD" | "AKL"
}

export class CmsApiError extends Error {
  status: number
  issues: Array<{ path: string; message: string }>

  constructor(status: number, message: string, issues: Array<{ path: string; message: string }> = []) {
    super(message)
    this.status = status
    this.issues = issues
  }
}

export async function cmsRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await rbacFetch(url, {
    ...init,
    headers: init?.body instanceof FormData ? init?.headers : { "Content-Type": "application/json", ...init?.headers },
  })
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const issues = Array.isArray(json.issues) ? (json.issues as CmsApiError["issues"]) : []
    const detail = issues.length ? ` (${issues[0].path || "data"}: ${issues[0].message})` : ""
    const fallback = res.status === 403 ? "Akses ditolak untuk aksi ini." : `Permintaan gagal (HTTP ${res.status})`
    throw new CmsApiError(res.status, `${(json.message as string) || fallback}${detail}`, issues)
  }
  return json as T
}

const request = cmsRequest

export const fetchCmsOverview = () => request<CmsOverviewResponse>("/admin/cms/overview")

export const fetchCmsSection = <K extends CmsSectionKey>(key: K) =>
  request<CmsSectionRecord<K>>(`/admin/cms/sections/${key}`)

export const saveCmsSection = <K extends CmsSectionKey>(key: K, payload: CmsSectionConfigMap[K]) =>
  request<CmsSectionRecord<K>>(`/admin/cms/sections/${key}`, {
    method: "PUT",
    body: JSON.stringify({ payload }),
  })

export function listAdminArticles(params: { status?: string; tag?: string; q?: string } = {}) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v)
  return request<CmsArticleListResponse>(`/admin/cms/articles${qs.toString() ? `?${qs}` : ""}`)
}

export const getAdminArticle = (id: string) => request<{ item: CmsArticleRecord }>(`/admin/cms/articles/${id}`)

export const createAdminArticle = (payload: CmsArticleUpsertPayload) =>
  request<{ item: CmsArticleRecord }>("/admin/cms/articles", { method: "POST", body: JSON.stringify(payload) })

export const updateAdminArticle = (id: string, patch: Partial<CmsArticleUpsertPayload>) =>
  request<{ item: CmsArticleRecord }>(`/admin/cms/articles/${id}`, { method: "PATCH", body: JSON.stringify(patch) })

export const deleteAdminArticle = (id: string) =>
  request<{ id: string; deleted: boolean }>(`/admin/cms/articles/${id}`, { method: "DELETE" })

export const fetchAdminCategories = async () =>
  (await request<{ categories: CmsLookupCategory[] }>("/admin/cms/lookup/categories")).categories

export async function searchAdminProducts(opts: { q?: string; ids?: string[]; category?: string; limit?: number } = {}) {
  const qs = new URLSearchParams()
  if (opts.category) qs.set("category", opts.category)
  if (opts.q) qs.set("q", opts.q)
  if (opts.ids?.length) qs.set("ids", opts.ids.join(","))
  if (opts.limit) qs.set("limit", String(opts.limit))
  return (await request<{ products: CmsLookupProduct[] }>(`/admin/cms/lookup/products?${qs}`)).products
}

/** Validates type/size client-side then uploads one image to Garage S3 via /admin/uploads. */
export async function uploadCmsImage(file: File): Promise<string> {
  if (!CMS_UPLOAD_TYPES.includes(file.type)) {
    throw new CmsApiError(400, "Format gambar harus JPG, PNG, atau WebP.")
  }
  if (file.size > CMS_UPLOAD_MAX_BYTES) {
    throw new CmsApiError(400, "Ukuran gambar maksimal 5 MB.")
  }
  const formData = new FormData()
  formData.append("files", file)
  const res = await rbacFetch("/admin/uploads", { method: "POST", body: formData })
  if (!res.ok) throw new CmsApiError(res.status, `Upload gagal (HTTP ${res.status})`)
  const json = (await res.json()) as { files?: Array<{ url?: string }>; uploads?: Array<{ url?: string }> }
  const url = (json.files || json.uploads || []).map((f) => f.url).find((u) => typeof u === "string" && u)
  if (!url) throw new CmsApiError(500, "Server tidak mengembalikan URL gambar.")
  return url
}

/** Mirrors backend safe-URL rules so admins get instant feedback. */
export function isSafeCmsHref(value: string): boolean {
  const v = value.trim()
  if (!v || /^\s*(javascript|vbscript|data|file):/i.test(v)) return false
  if (v.startsWith("/")) return !v.startsWith("//")
  return /^https?:\/\/\S+$/i.test(v)
}

export function generateCmsId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export interface AdminStoreSettingsResponse {
  storeBrandingPolicies: StoreBrandingPoliciesConfig
  storeConfig: StoreConfigPayload
  bestSellers: BestSellersConfig
  edukasiSettings: EdukasiSettingsConfig
  updatedAt?: string | null
  updatedBy?: string | null
}

export type AdminStoreSettingsPatch = Partial<
  Pick<AdminStoreSettingsResponse, "storeBrandingPolicies" | "storeConfig" | "bestSellers" | "edukasiSettings">
>

export const fetchAdminStoreSettings = () =>
  request<AdminStoreSettingsResponse>("/admin/cms/store-settings")

export const saveAdminStoreSettings = (payload: AdminStoreSettingsPatch) =>
  request<AdminStoreSettingsResponse>("/admin/cms/store-settings", {
    method: "PUT",
    body: JSON.stringify(payload),
  })

export interface AdminStaticPageListResponse {
  items: StaticPageRecord[]
  total?: number
}

export function listAdminStaticPages(params: { status?: string; q?: string } = {}) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v)
  return request<AdminStaticPageListResponse>(`/admin/cms/static-pages${qs.toString() ? `?${qs}` : ""}`)
}

export const getAdminStaticPage = (id: string) =>
  request<{ item: StaticPageRecord }>(`/admin/cms/static-pages/${id}`)

export const createAdminStaticPage = (payload: StaticPageUpsertPayload) =>
  request<{ item: StaticPageRecord }>("/admin/cms/static-pages", {
    method: "POST",
    body: JSON.stringify(payload),
  })

export const updateAdminStaticPage = (id: string, patch: Partial<StaticPageUpsertPayload>) =>
  request<{ item: StaticPageRecord }>(`/admin/cms/static-pages/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  })

export const deleteAdminStaticPage = (id: string) =>
  request<{ id: string; deleted: boolean }>(`/admin/cms/static-pages/${id}`, {
    method: "DELETE",
  })

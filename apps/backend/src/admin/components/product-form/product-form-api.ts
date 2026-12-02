import type {
  ActiveVariantPayload,
  InventoryItemOption,
  MasterAkdRecord,
  ProductApiDetail,
  ProductCategoryOption,
  ProductCollectionOption,
  SalesChannelOption,
  ShippingProfileOption,
} from "./types"

async function safeFetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { credentials: "include" })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export interface ProductReferencesResult {
  categories: ProductCategoryOption[]
  collections: ProductCollectionOption[]
  inventoryItems: InventoryItemOption[]
  akdOptions: MasterAkdRecord[]
  defaultSalesChannelId: string | null
  defaultShippingProfileId: string | null
}

export async function fetchProductReferences(): Promise<ProductReferencesResult> {
  const [catRes, colRes, invRes, akdRes, scRes, spRes] = await Promise.all([
    safeFetchJson<{ product_categories?: ProductCategoryOption[] }>(
      "/admin/product-categories?limit=100"
    ),
    safeFetchJson<{ collections?: ProductCollectionOption[] }>(
      "/admin/collections?limit=100"
    ),
    safeFetchJson<{ inventory_items?: InventoryItemOption[] }>(
      "/admin/inventory-items?limit=100"
    ),
    safeFetchJson<{ items?: MasterAkdRecord[] }>(
      "/admin/master-akd?active_only=true"
    ),
    safeFetchJson<{ sales_channels?: SalesChannelOption[] }>(
      "/admin/sales-channels?limit=20"
    ),
    safeFetchJson<{ shipping_profiles?: ShippingProfileOption[] }>(
      "/admin/shipping-profiles?limit=20"
    ),
  ])

  let akdOptions: MasterAkdRecord[] = []
  if (Array.isArray(akdRes?.items)) {
    akdOptions = akdRes.items
  } else {
    const fallbackAkd = await safeFetchJson<{ items?: MasterAkdRecord[] }>(
      "/admin/master-akd"
    )
    if (Array.isArray(fallbackAkd?.items)) akdOptions = fallbackAkd.items
  }

  const defSc =
    Array.isArray(scRes?.sales_channels) && scRes.sales_channels.length > 0
      ? scRes.sales_channels.find((s) => /default/i.test(s.name || "")) ||
        scRes.sales_channels[0]
      : null

  const defSp =
    Array.isArray(spRes?.shipping_profiles) && spRes.shipping_profiles.length > 0
      ? spRes.shipping_profiles.find(
          (s) => s.type === "default" || /default/i.test(s.name || "")
        ) || spRes.shipping_profiles[0]
      : null

  return {
    categories: Array.isArray(catRes?.product_categories)
      ? catRes.product_categories
      : [],
    collections: Array.isArray(colRes?.collections) ? colRes.collections : [],
    inventoryItems: Array.isArray(invRes?.inventory_items)
      ? invRes.inventory_items.filter((i) => Boolean(i.sku))
      : [],
    akdOptions,
    defaultSalesChannelId: defSc?.id ?? null,
    defaultShippingProfileId: defSp?.id ?? null,
  }
}

export async function fetchProductDetail(
  productId: string
): Promise<ProductApiDetail> {
  const encodedId = encodeURIComponent(productId)
  let res = await fetch(
    `/admin/products/${encodedId}?fields=+metadata,+categories,+collection,+images,+options,+variants,+variants.prices`,
    { credentials: "include" }
  )
  if (!res.ok) {
    res = await fetch(`/admin/products/${encodedId}`, {
      credentials: "include",
    })
  }
  if (!res.ok) {
    throw new Error(`Produk tidak ditemukan (HTTP ${res.status})`)
  }
  const json = (await res.json()) as { product?: ProductApiDetail }
  if (!json.product) {
    throw new Error("Produk tidak ditemukan.")
  }
  return json.product
}

export async function uploadProductImages(files: File[]): Promise<string[]> {
  const formData = new FormData()
  for (const file of files) formData.append("files", file)

  const res = await fetch("/admin/uploads", {
    method: "POST",
    credentials: "include",
    body: formData,
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => "")
    throw new Error(errText || `Upload gagal (HTTP ${res.status})`)
  }
  const json = (await res.json()) as {
    files?: Array<{ url?: string }>
    uploads?: Array<{ url?: string }>
  }
  const uploaded = (json.files || json.uploads || [])
    .map((f) => f.url)
    .filter((u): u is string => typeof u === "string" && u.trim().length > 0)

  if (uploaded.length === 0) {
    throw new Error("Gagal mendapatkan URL gambar dari server.")
  }
  return uploaded
}

export async function createQuickAkdRecord(payload: {
  nomor_izin: string
  jenis: "AKD" | "AKL"
  nama_produk: string
  masa_berlaku: string | null
}): Promise<MasterAkdRecord> {
  const res = await fetch("/admin/master-akd", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, is_active: true }),
  })
  const json = (await res.json().catch(() => ({}))) as {
    item?: MasterAkdRecord
    message?: string
    error?: string
  }
  if (!res.ok || !json.item) {
    throw new Error(
      json.message ||
        json.error ||
        `Gagal menyimpan izin edar (HTTP ${res.status})`
    )
  }
  return json.item
}

export async function saveProductRecord(
  url: string,
  payload: Record<string, unknown>,
  fallbackError: string
): Promise<string | null> {
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const json = (await res.json().catch(() => ({}))) as { message?: string; product?: { id?: string } }
  if (!res.ok) {
    throw new Error(json.message || `${fallbackError} (HTTP ${res.status})`)
  }
  return json.product?.id ?? null
}

export async function syncProductVariants(
  productId: string,
  activeVariants: ActiveVariantPayload[],
  originalVariantIds: string[]
): Promise<void> {
  const encodedId = encodeURIComponent(productId)
  const keptIds = new Set<string>()

  for (const v of activeVariants) {
    const variantMeta = {
      ...v.preservedMetadata,
      price: v.price,
      original_price: v.compareAtPrice > 0 ? v.compareAtPrice : null,
      compare_at_price: v.compareAtPrice > 0 ? v.compareAtPrice : null,
      discount_percent: v.discountPercent,
    }
    const url = v.existingId
      ? `/admin/products/${encodedId}/variants/${encodeURIComponent(v.existingId)}`
      : `/admin/products/${encodedId}/variants`
    const body = v.existingId
      ? {
          title: v.title,
          sku: v.sku || null,
          prices: [{ amount: v.price, currency_code: "idr" }],
          metadata: variantMeta,
        }
      : {
          title: v.title,
          sku: v.sku,
          manage_inventory: true,
          prices: [{ amount: v.price, currency_code: "idr" }],
          metadata: variantMeta,
        }

    if (v.existingId) keptIds.add(v.existingId)

    const res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as { message?: string }
      const action = v.existingId ? "memperbarui" : "menambah"
      throw new Error(errJson.message || `Gagal ${action} varian "${v.title}"`)
    }
  }

  for (const oldId of originalVariantIds) {
    if (!keptIds.has(oldId)) {
      await fetch(`/admin/products/${encodedId}/variants/${encodeURIComponent(oldId)}`, {
        method: "DELETE",
        credentials: "include",
      })
    }
  }
}

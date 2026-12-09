export interface ProductCategoryOption {
  id: string
  name: string
  handle?: string
}

export interface ProductCollectionOption {
  id: string
  title: string
  handle?: string
}

export interface InventoryItemOption {
  id: string
  sku?: string | null
  title?: string | null
}

export interface MasterAkdRecord {
  id: string
  nomor_izin: string
  jenis: "AKD" | "AKL" | string
  nama_produk: string
  masa_berlaku?: string | null
  is_active?: boolean
}

export interface SalesChannelOption {
  id: string
  name?: string
}

export interface ShippingProfileOption {
  id: string
  name?: string
  type?: string
}

export interface VariantRow {
  localId: string
  existingId?: string
  title: string
  skuMode: "manual" | "inventory"
  sku: string
  price: string
  compareAtPrice: string
  preservedMetadata?: Record<string, unknown>
}

export interface CompareAtValidation {
  isValid: boolean
  error: string | null
  discountPercent: number
  priceNum: number
  compareNum: number
}

export interface SpecRow {
  localId: string
  label: string
  value: string
}

export interface ProductApiVariant {
  id: string
  title?: string
  sku?: string | null
  prices?: Array<{ amount?: number; currency_code?: string }>
  metadata?: Record<string, unknown> | null
}

export interface ProductApiDetail {
  id: string
  title: string
  subtitle?: string | null
  handle?: string | null
  description?: string | null
  status?: string
  discountable?: boolean
  weight?: number | null
  length?: number | null
  width?: number | null
  height?: number | null
  thumbnail?: string | null
  images?: Array<{ id?: string; url: string }>
  categories?: Array<{ id: string; name?: string }>
  collection_id?: string | null
  collection?: { id: string; title?: string } | null
  options?: Array<{ id: string; title: string; values?: Array<{ value: string }> }>
  variants?: ProductApiVariant[]
  metadata?: Record<string, unknown> | null
}

export interface ProductFormFields {
  title: string
  /** Short display name used on storefront cards (metadata.short_name). */
  shortName: string
  /** Custom <title> for search engines (metadata.seo_title, max 70). */
  seoTitle: string
  /** Custom meta description (metadata.seo_description, max 160). */
  seoDescription: string
  subtitle: string
  handle: string
  description: string
  optionTitle: string
  singlePrice: string
  compareAtPrice: string
  singleSkuMode: "manual" | "inventory"
  singleSku: string
  weight: string
  lengthCm: string
  widthCm: string
  heightCm: string
  categoryId: string
  collectionId: string
  discountable: boolean
  nieAkdAkl: string
  brand: string
  kemasanUnit: string
  sterilitas: string
  material: string
  requiresUnboxingVideo: boolean
  storageGuide: string
  warrantyPolicy: string
  /** Storefront "Penawaran Spesial" auto-selection flag (metadata.is_best_deal). */
  isBestDeal: boolean
  /** Storefront "Terlaris" ordering flag until sales data exists (metadata.is_best_seller). */
  isBestSeller: boolean
}

export type UpdateProductField = <K extends keyof ProductFormFields>(
  key: K,
  value: ProductFormFields[K]
) => void

export interface QuickAkdState {
  open: boolean
  number: string
  jenis: "AKD" | "AKL"
  name: string
  expiry: string
  saving: boolean
  error: string | null
}

export interface ChecklistItem {
  id: string
  label: string
  done: boolean
}

export interface ProductChecklist {
  items: ChecklistItem[]
  doneCount: number
  total: number
  percent: number
}

export interface ProductFormBanner {
  type: "success" | "error"
  message: string
}

export interface ActiveVariantPayload {
  existingId?: string
  title: string
  sku?: string
  price: number
  compareAtPrice: number
  discountPercent: number
  compareValidation: CompareAtValidation
  preservedMetadata: Record<string, unknown>
}

export interface ProductFormProps {
  mode: "create" | "edit"
  productId?: string
}

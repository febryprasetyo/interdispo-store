import type { CSSProperties } from "react"
import type {
  CompareAtValidation,
  ProductChecklist,
  ProductFormFields,
  SpecRow,
  VariantRow,
} from "./types"

export const CATALOG_PRODUCTS_ROUTE = "/app/catalog-products"

export const DEFAULT_STORAGE_GUIDE =
  "Simpan di tempat sejuk dan kering (suhu 15°C–30°C), terhindar dari paparan sinar matahari langsung dan kelembapan berlebih."

export const DEFAULT_WARRANTY_POLICY =
  "Garansi Ganti Baru (Wajib Video Unboxing Tanpa Jeda)"

export const STERILITY_PRESETS = [
  "Non-Steril (Higienis)",
  "Steril (EO Gas)",
  "Steril (Gamma)",
]

export const INITIAL_PRODUCT_FIELDS: ProductFormFields = {
  title: "",
  shortName: "",
  seoTitle: "",
  seoDescription: "",
  subtitle: "",
  handle: "",
  description: "",
  optionTitle: "Varian",
  singlePrice: "",
  compareAtPrice: "",
  singleSkuMode: "manual",
  singleSku: "",
  weight: "",
  lengthCm: "",
  widthCm: "",
  heightCm: "",
  categoryId: "",
  collectionId: "",
  discountable: true,
  nieAkdAkl: "",
  brand: "",
  kemasanUnit: "",
  sterilitas: "Non-Steril (Higienis)",
  material: "",
  requiresUnboxingVideo: true,
  storageGuide: DEFAULT_STORAGE_GUIDE,
  warrantyPolicy: DEFAULT_WARRANTY_POLICY,
  isBestDeal: false,
  isBestSeller: false,
}

export const INPUT_STYLE: CSSProperties = {
  backgroundColor: "var(--id-surface-subtle)",
  borderColor: "var(--id-border)",
  color: "var(--id-text)",
}

export const SURFACE_INPUT_STYLE: CSSProperties = {
  backgroundColor: "var(--id-surface)",
  borderColor: "var(--id-border)",
  color: "var(--id-text)",
}

export const CARD_STYLE: CSSProperties = {
  backgroundColor: "var(--id-surface)",
  borderColor: "var(--id-border)",
  color: "var(--id-text)",
}

export const INPUT_CLASS_NAME =
  "w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors focus:ring-2 focus:ring-blue-500/30"

export const LABEL_CLASS_NAME = "block text-xs font-semibold mb-1.5"

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`
}

export function slugifyHandle(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 96)
}

export function parseNumberOrNull(val: string): number | null {
  const cleaned = val.replace(/[^0-9.]/g, "").trim()
  if (!cleaned) return null
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : null
}

export function parseIntOrZero(val: string): number {
  const cleaned = val.replace(/[^0-9]/g, "").trim()
  if (!cleaned) return 0
  const num = parseInt(cleaned, 10)
  return Number.isFinite(num) ? num : 0
}

export function resolveImageUrl(url: string): string {
  const trimmed = url.trim()
  if (trimmed.startsWith("/images/") && typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:3000${trimmed}`
  }
  return trimmed
}

export function validateCompareAtPrice(
  priceStr: string,
  compareStr: string
): CompareAtValidation {
  const cleanCompare = compareStr.trim()
  const priceNum = Number.parseInt(priceStr.replace(/[^0-9]/g, ""), 10) || 0
  const compareNum = Number.parseInt(cleanCompare.replace(/[^0-9]/g, ""), 10) || 0

  if (!cleanCompare || compareNum === 0) {
    return { isValid: true, error: null, discountPercent: 0, priceNum, compareNum: 0 }
  }
  if (priceNum <= 0) {
    return {
      isValid: false,
      error: "Isi harga jual terlebih dahulu sebelum mengisi harga coret.",
      discountPercent: 0,
      priceNum,
      compareNum,
    }
  }
  if (compareNum < priceNum) {
    return {
      isValid: false,
      error: "Harga coret tidak boleh di bawah harga jual.",
      discountPercent: 0,
      priceNum,
      compareNum,
    }
  }
  if (compareNum === priceNum) {
    return {
      isValid: false,
      error: "Harga coret harus lebih tinggi dari harga jual.",
      discountPercent: 0,
      priceNum,
      compareNum,
    }
  }

  const discountPercent = Math.round(((compareNum - priceNum) / compareNum) * 100)
  return { isValid: true, error: null, discountPercent, priceNum, compareNum }
}

export function computeProductChecklist(
  fields: ProductFormFields,
  images: string[],
  multiVariant: boolean,
  variantRows: VariantRow[],
  specs: SpecRow[]
): ProductChecklist {
  const hasBasicInfo =
    fields.title.trim().length > 0 && fields.handle.trim().length > 0
  const hasPhotos = images.length > 0
  const hasPricingSku = multiVariant
    ? variantRows.length > 0 &&
      variantRows.every(
        (v) =>
          v.title.trim().length > 0 &&
          parseIntOrZero(v.price) > 0 &&
          v.sku.trim().length > 0
      )
    : parseIntOrZero(fields.singlePrice) > 0 && fields.singleSku.trim().length > 0
  const hasShipping = (parseNumberOrNull(fields.weight) ?? 0) > 0
  const hasCategoryAkd =
    fields.categoryId.trim().length > 0 && fields.nieAkdAkl.trim().length > 0
  const hasSpecs = specs.some(
    (s) => s.label.trim().length > 0 && s.value.trim().length > 0
  )

  const items = [
    { id: "basic", label: "Informasi Dasar", done: hasBasicInfo },
    { id: "photos", label: "Foto Produk", done: hasPhotos },
    { id: "pricing", label: "Harga & SKU", done: hasPricingSku },
    { id: "shipping", label: "Berat & Dimensi", done: hasShipping },
    { id: "legal", label: "Kategori & Izin Edar AKD/AKL", done: hasCategoryAkd },
    { id: "specs", label: "Spesifikasi Produk", done: hasSpecs },
  ]
  const doneCount = items.filter((i) => i.done).length
  return {
    items,
    doneCount,
    total: items.length,
    percent: Math.round((doneCount / items.length) * 100),
  }
}

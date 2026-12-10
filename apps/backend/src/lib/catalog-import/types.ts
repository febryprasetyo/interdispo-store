/** Contract of `manifest.json` consumed by `scripts/import-catalog-products.ts`. */

export interface ImportCategory {
  handle: string
  name: string
  rank: number
  description?: string
  accent_color: string
  icon_name: string
}

export interface ImportPermit {
  /** Full permit number including its type prefix, e.g. "AKL 20805620390". */
  nomor_izin: string
  jenis: "AKL" | "AKD"
  nama_produk: string
}

export interface ImportSpec {
  label: string
  value: string
}

export interface ImportProduct {
  title: string
  handle: string
  sku: string
  /** IDR, whole rupiah. */
  price: number
  /** Grams. */
  weight: number
  dimensions: { length: number; width: number; height: number }
  /** Handle of a category in the manifest. */
  category: string
  short_name: string
  description: string
  /** File names inside `<dir>/images`, first one is the thumbnail. */
  images: string[]
  stock: number
  metadata: {
    brand: string
    nie_akd_akl: string
    kemasan_unit: string
    sterilitas: string
    material: string
  }
  specs: ImportSpec[]
}

export interface ImportManifest {
  categories: ImportCategory[]
  permits: ImportPermit[]
  products: ImportProduct[]
}

export interface ImportOptions {
  dir: string
  apply: boolean
  status: "draft" | "published"
}

export type ImportLog = (step: string, message: string) => void

import productsData from "@/mocks/data/products.json"
import type { Product } from "./types"

type RawMockProduct = Omit<Product, "images"> & { images?: string[]; rating?: number; reviewCount?: number }

/** Normalizes mock JSON to the shared contract (adds `images`, drops rating fields). */
export function normalizeMockProduct(raw: RawMockProduct): Product {
  const { rating: _rating, reviewCount: _reviewCount, ...rest } = raw
  return { ...rest, images: raw.images?.length ? raw.images : [raw.imageUrl] }
}

export const PRODUCTS: Product[] = (productsData as unknown as RawMockProduct[]).map(normalizeMockProduct)

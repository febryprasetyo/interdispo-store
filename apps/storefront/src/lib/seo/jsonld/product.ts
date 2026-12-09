import type { Product } from "@interdispo/shared-types"
import { absoluteUrl } from "@/lib/seo/site"
import { compact, organizationRef, SCHEMA_CONTEXT, toAbsoluteMediaUrl, type JsonLdObject } from "./content"

const IN_STOCK = "https://schema.org/InStock"
const OUT_OF_STOCK = "https://schema.org/OutOfStock"

function property(name: string, value: string | null | undefined): JsonLdObject | undefined {
  return value?.trim() ? { "@type": "PropertyValue", name, value } : undefined
}

function sellerOf(sellerName?: string): JsonLdObject {
  const name = sellerName?.trim()
  return name ? { "@type": "Organization", name, ...organizationRef() } : organizationRef()
}

function buildOffers(product: Product, url: string, seller: JsonLdObject): JsonLdObject {
  const priced = (product.variants ?? []).filter((v) => v.price > 0)
  if (priced.length >= 2) {
    const prices = priced.map((v) => v.price)
    const totalStock = priced.reduce((sum, v) => sum + Math.max(0, v.stock), 0)
    return {
      "@type": "AggregateOffer",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: priced.length,
      priceCurrency: "IDR",
      availability: totalStock > 0 ? IN_STOCK : OUT_OF_STOCK,
      url,
      seller,
    }
  }
  return {
    "@type": "Offer",
    price: product.price,
    priceCurrency: "IDR",
    availability: product.stock > 0 ? IN_STOCK : OUT_OF_STOCK,
    url,
    itemCondition: "https://schema.org/NewCondition",
    seller,
  }
}

/**
 * Returns null when there is no valid price (never emit a price-0 offer).
 * `sellerName` names the seller Organization (same @id as the site Organization).
 */
export function productJsonLd(product: Product, sellerName?: string): JsonLdObject | null {
  if (!(product.price > 0)) return null
  const url = absoluteUrl(`/produk/${product.slug}`)
  const images = (product.images?.length ? product.images : [product.imageUrl])
    .map((src) => toAbsoluteMediaUrl(src))
    .filter((src): src is string => Boolean(src))
  const meta = product.metadata
  return compact({
    "@context": SCHEMA_CONTEXT,
    "@type": "Product",
    name: product.title,
    image: images,
    description: product.description,
    sku: product.sku,
    brand: meta?.brand?.trim() ? { "@type": "Brand", name: meta.brand } : undefined,
    category: product.categoryName,
    additionalProperty: [
      property("Nomor Izin Edar", meta?.nie_akd_akl),
      property("Kemasan", meta?.kemasan_unit),
      property("Sterilitas", meta?.sterilitas),
    ],
    offers: buildOffers(product, url, sellerOf(sellerName)),
    url,
  })
}

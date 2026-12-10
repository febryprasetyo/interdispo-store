/* eslint-disable @typescript-eslint/no-explicit-any -- assertions walk loosely typed JSON-LD output */
import { describe, expect, it } from "vitest"
import type { CmsArticleRecord, Product, StoreBrandingConfig, StoreLocationConfig } from "@interdispo/shared-types"
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonld/organization"
import { productJsonLd } from "@/lib/seo/jsonld/product"
import { articleJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/jsonld/content"

const product: Product = {
  id: "p1",
  slug: "sarung-tangan",
  sku: "ST-001",
  title: "Sarung Tangan Medis",
  shortName: "Sarung Tangan",
  categoryId: "c1",
  categorySlug: "apd",
  categoryName: "APD",
  price: 85000,
  stock: 10,
  metadata: {
    nie_akd_akl: "AKD 20902310412",
    kemasan_unit: "Box isi 100 pcs",
    brand: "INTERDISPO",
    sterilitas: "Non-Steril",
    requires_unboxing_video: false,
  },
  weightGrams: 500,
  dimensionsCm: "10x10x10",
  description: "Sarung tangan \"latex\" </script>",
  imageUrl: "/media/a.jpg",
  images: ["/media/a.jpg", "https://api.interdispo.co.id/media/b.jpg"],
  clinicalSpecs: [],
}

const branding = {
  storeName: "Interdispo",
  logoUrl: "/logo.png",
  logoAlt: "Interdispo",
  footerTagline: "",
  copyrightText: "",
  defaultSeoTitle: "",
  defaultSeoDescription: "",
} as StoreBrandingConfig
const contact = { whatsappNumber: "6287834928999", email: "cs@interdispo.co.id" } as StoreLocationConfig["csCard"]

describe("productJsonLd", () => {
  it("builds a full product", () => {
    const j = productJsonLd(product) as any
    expect(j["@context"]).toBe("https://schema.org")
    expect(j.offers.price).toBe(85000)
    expect(j.offers.priceCurrency).toBe("IDR")
    expect(j.offers.availability).toBe("https://schema.org/InStock")
    expect(j.brand.name).toBe("INTERDISPO")
    expect(j.image[0]).toBe("https://www.interdispo.co.id/media/a.jpg")
    expect(j.image[1]).toBe("https://api.interdispo.co.id/media/b.jpg")
    expect(j.additionalProperty).toContainEqual(
      expect.objectContaining({ "@type": "PropertyValue", name: "Nomor Izin Edar", value: "AKD 20902310412" }),
    )
    expect(j.offers.seller["@id"]).toBe("https://www.interdispo.co.id/#organization")
  })
  it("names the seller organization when a store name is given", () => {
    const j = productJsonLd(product, "Interdispo Store") as any
    expect(j.offers.seller).toEqual({
      "@type": "Organization",
      name: "Interdispo Store",
      "@id": "https://www.interdispo.co.id/#organization",
    })
  })
  it("gives an aggregate offer a url and seller", () => {
    const j = productJsonLd(
      {
        ...product,
        variants: [
          { label: "A", sku: "A", price: 10000, stock: 1 },
          { label: "B", sku: "B", price: 25000, stock: 0 },
        ],
      },
      "Interdispo Store",
    ) as any
    expect(j.offers["@type"]).toBe("AggregateOffer")
    expect(j.offers.url).toBe(j.url)
    expect(j.offers.seller.name).toBe("Interdispo Store")
  })
  it("marks zero stock out of stock", () => {
    expect((productJsonLd({ ...product, stock: 0 }) as any).offers.availability).toBe("https://schema.org/OutOfStock")
  })
  it("uses AggregateOffer for multiple priced variants", () => {
    const j = productJsonLd({
      ...product,
      variants: [
        { label: "S", sku: "a", price: 10000, stock: 1 },
        { label: "L", sku: "b", price: 25000, stock: 0 },
      ],
    }) as any
    expect(j.offers["@type"]).toBe("AggregateOffer")
    expect(j.offers.lowPrice).toBe(10000)
    expect(j.offers.highPrice).toBe(25000)
    expect(j.offers.offerCount).toBe(2)
  })
  it("omits empty values", () => {
    const j = productJsonLd({
      ...product,
      images: [],
      imageUrl: "",
      sku: "",
      metadata: { ...product.metadata, nie_akd_akl: null, brand: "", kemasan_unit: "", sterilitas: "" },
    }) as any
    expect(j).not.toHaveProperty("image")
    expect(j).not.toHaveProperty("brand")
    expect(j).not.toHaveProperty("sku")
    expect(JSON.stringify(j)).not.toContain("PropertyValue")
    const s = JSON.stringify(j)
    expect(s).not.toContain('""')
    expect(s).not.toContain("null")
  })
  it("returns null for price 0", () => {
    expect(productJsonLd({ ...product, price: 0 })).toBeNull()
  })
})

describe("organization / website", () => {
  it("emits OnlineStore without hours or geo", () => {
    const j = organizationJsonLd({ branding, contact, address: "Rawagelam", areaServed: ["ID"] }) as any
    expect(j["@type"]).toContain("OnlineStore")
    expect(j).not.toHaveProperty("openingHours")
    expect(j).not.toHaveProperty("geo")
    expect(j.contactPoint.telephone.startsWith("+62")).toBe(true)
    expect(j.address.streetAddress).toBe("Rawagelam")
    expect(j.logo).toBe("https://www.interdispo.co.id/logo.png")
  })
  it("emits website search action", () => {
    const j = websiteJsonLd("Interdispo") as any
    expect(j.potentialAction.target).toBe("https://www.interdispo.co.id/katalog?q={search_term_string}")
  })
})

describe("content builders", () => {
  it("builds breadcrumbs", () => {
    const j = breadcrumbJsonLd([{ label: "Beranda", href: "/" }, { label: "Produk" }]) as any
    expect(j.itemListElement[0].position).toBe(1)
    expect(j.itemListElement[0].item).toBe("https://www.interdispo.co.id/")
    expect(j.itemListElement[1]).not.toHaveProperty("item")
  })
  it("builds article with org author fallback", () => {
    const article = {
      slug: "x", title: "T", excerpt: "E", seoDescription: null, coverImage: "",
      publishedAt: "2026-01-01", updatedAt: "2026-01-02", authorName: "",
    } as unknown as CmsArticleRecord
    const j = articleJsonLd(article, "Interdispo") as any
    expect(j.author["@type"]).toBe("Organization")
    expect(j.description).toBe("E")
    expect(j).not.toHaveProperty("image")
    expect(j.mainEntityOfPage).toContain("/edukasi/x")
  })
  it("faq returns null when empty", () => {
    expect(faqJsonLd([])).toBeNull()
    expect((faqJsonLd([{ question: "q", answer: "a" }]) as any).mainEntity[0].acceptedAnswer.text).toBe("a")
  })
  it("never emits aggregateRating", () => {
    const all = [
      productJsonLd(product), organizationJsonLd({ branding, contact }), websiteJsonLd("x"),
      breadcrumbJsonLd([]), faqJsonLd([{ question: "q", answer: "a" }]),
    ]
    expect(JSON.stringify(all)).not.toContain("aggregateRating")
  })
})

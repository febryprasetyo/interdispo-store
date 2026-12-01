import homepageJson from "@/mocks/data/homepage.json"
import type {
  HealthTipData,
  HeroSlideData,
  HomepageFooterData,
  HomepagePayload,
  Product,
  ShowcaseConfigData,
  TrustPillarData,
} from "../types"
import { MOCK_CATEGORIES, MOCK_PRODUCTS, mockGetProducts } from "./catalog-mock"

interface RawShowcaseEntry {
  id: string
  sectionTitle: string
  kiker: string
  bannerTitle: string
  bannerImage: string
  categorySlug: string
  sourceCategories?: { slug: string; limit: number }[]
  variant: "blue" | "teal" | "navy"
}

interface RawHomepageFile {
  heroSlides: HeroSlideData[]
  trustPillars: TrustPillarData[]
  showcases: RawShowcaseEntry[]
  healthTips: HealthTipData[]
  footer: HomepageFooterData
}

const HOMEPAGE_DATA = homepageJson as RawHomepageFile

export function mockGetHomepage(): HomepagePayload {
  const bestDeals = MOCK_PRODUCTS.filter((p) => p.isBestDeal).sort(
    (a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0)
  )
  const extraDeals = MOCK_PRODUCTS.filter(
    (p) => !p.isBestDeal && (p.discountPercent ?? 0) > 0
  ).sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))
  const deals = [...bestDeals, ...extraDeals].slice(0, 5)

  const bestSellers = [...MOCK_PRODUCTS]
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 10)

  const showcases: ShowcaseConfigData[] = HOMEPAGE_DATA.showcases.map((sc) => {
    const sources = sc.sourceCategories ?? [{ slug: sc.categorySlug, limit: 4 }]
    const products: Product[] = []

    for (const src of sources) {
      const matched = mockGetProducts({
        categorySlug: src.slug,
        sort: "popular",
        limit: src.limit,
      }).products
      products.push(...matched)
    }

    return {
      id: sc.id,
      sectionTitle: sc.sectionTitle,
      kiker: sc.kiker,
      bannerTitle: sc.bannerTitle,
      bannerImage: sc.bannerImage,
      categorySlug: sc.categorySlug,
      variant: sc.variant,
      products: products.slice(0, 4),
    }
  })

  return {
    heroSlides: HOMEPAGE_DATA.heroSlides,
    trustPillars: HOMEPAGE_DATA.trustPillars,
    categories: MOCK_CATEGORIES,
    deals,
    bestSellers,
    showcases,
    healthTips: HOMEPAGE_DATA.healthTips,
    footer: HOMEPAGE_DATA.footer,
  }
}

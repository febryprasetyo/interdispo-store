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
import { MOCK_BEST_DEALS, MOCK_CMS_ARTICLES, MOCK_FEATURED_CATEGORIES_META } from "./cms-mock"
import { MOCK_BEST_SELLERS, MOCK_EDUKASI_SETTINGS } from "./unification-mock"

const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

function mockHealthTips(): HealthTipData[] {
  return MOCK_CMS_ARTICLES.filter((a) => a.status === "published")
    .slice(0, 3)
    .map((a) => {
      const d = a.publishedAt ? new Date(a.publishedAt) : null
      const date = d ? `${d.getUTCDate()} ${MONTHS_ID[d.getUTCMonth()]} ${d.getUTCFullYear()} \u2022 ` : ""
      return {
        id: a.id,
        slug: a.slug,
        img: a.coverImage,
        tag: a.tag,
        col: a.tagColor,
        dt: `${date}${a.readTimeMinutes} menit baca`,
        title: a.title,
        excerpt: a.excerpt,
        href: `/edukasi/${a.slug}`,
        externalHref: a.externalHref,
      }
    })
}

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
    .sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))
    .slice(0, 10)

  const showcases: ShowcaseConfigData[] = HOMEPAGE_DATA.showcases.map((sc) => {
    // Automatic showcases follow the main category (mirrors backend hydrator).
    const products: Product[] = mockGetProducts({ kategori: sc.categorySlug, sort: "popular", limit: 4 }).products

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
    heroAutoplayMs: 6500,
    trustPillars: HOMEPAGE_DATA.trustPillars,
    categories: MOCK_CATEGORIES,
    featuredCategoriesMeta: MOCK_FEATURED_CATEGORIES_META,
    bestDealsConfig: MOCK_BEST_DEALS,
    deals,
    bestSellersConfig: MOCK_BEST_SELLERS,
    bestSellers,
    showcases,
    healthTips: mockHealthTips(),
    edukasiSettings: MOCK_EDUKASI_SETTINGS,
    footer: HOMEPAGE_DATA.footer,
  }
}

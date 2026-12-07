import type {
  BestDealsConfig,
  BestSellersConfig,
  CategoryShowcaseConfigItem,
  CmsArticleRecord,
  FeaturedCategoriesConfig,
  HeroSlideConfigItem,
  TrustPillarConfigItem,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { listCmsArticles } from "./articles-store"
import { loadActiveCategories, loadPublishedProducts } from "./catalog-queries"
import type { HealthTipPayload, StorefrontCategory, StorefrontProduct } from "./catalog-types"
import { getCmsSectionPayload } from "./sections-store"
import { resolveShowcaseCtaLabel, resolveShowcaseFilterUrl } from "./showcase-filter-url"
import { getBestSellersConfig, getEdukasiSettings } from "./unification-store"

const SHOWCASE_MAX_PRODUCTS = 4
const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

const byActiveSort = <T extends { isActive?: boolean; sortOrder: number }>(items: T[]): T[] =>
  items.filter((i) => i.isActive !== false).sort((a, b) => a.sortOrder - b.sortOrder)

/** Applies enable/countdown/expiry rules and picks deal products (pure, testable). */
export function resolveBestDealsState(
  config: BestDealsConfig,
  catalog: StorefrontProduct[],
  now: number = Date.now()
): { config: BestDealsConfig; deals: StorefrontProduct[] } {
  const resolved: BestDealsConfig = { ...config }
  if (!resolved.enabled) return { config: resolved, deals: [] }

  if (resolved.countdownMode === "fixed_deadline") {
    const end = resolved.countdownEndAt ? Date.parse(resolved.countdownEndAt) : NaN
    const expired = !Number.isFinite(end) || end <= now
    if (expired && resolved.expiredBehavior === "hide_section") {
      return { config: { ...resolved, enabled: false }, deals: [] }
    }
    if (expired) resolved.countdownMode = "hidden"
  }

  const max = Math.min(Math.max(resolved.maxItems, 1), 5)
  let deals: StorefrontProduct[]
  if (resolved.selectionMode === "manual") {
    const byId = new Map(catalog.map((p) => [p.id, p]))
    deals = resolved.productIds
      .map((id) => byId.get(id))
      .filter((p): p is StorefrontProduct => Boolean(p))
      .slice(0, max)
  } else {
    deals = catalog
      .filter((p) => (p.discountPercent ?? 0) > 0)
      .sort(
        (a, b) =>
          Number(Boolean(b.isBestDeal)) - Number(Boolean(a.isBestDeal)) ||
          (b.discountPercent ?? 0) - (a.discountPercent ?? 0) ||
          (b.soldCount ?? 0) - (a.soldCount ?? 0)
      )
      .slice(0, max)
  }
  return { config: resolved, deals }
}

/** Merges product groups preserving order, removing duplicate ids, capped at 4. */
export function dedupeAndCapShowcaseProducts(groups: StorefrontProduct[][]): StorefrontProduct[] {
  const seen = new Set<string>()
  const result: StorefrontProduct[] = []
  for (const group of groups) {
    for (const p of group) {
      if (seen.has(p.id)) continue
      seen.add(p.id)
      result.push(p)
      if (result.length >= SHOWCASE_MAX_PRODUCTS) return result
    }
  }
  return result
}

export function formatArticleDate(iso: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return `${d.getUTCDate()} ${MONTHS_ID[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

export function mapArticleToHealthTip(article: CmsArticleRecord): HealthTipPayload {
  const date = formatArticleDate(article.publishedAt)
  const read = `${article.readTimeMinutes} menit baca`
  return {
    id: article.id,
    slug: article.slug,
    img: article.coverImage,
    tag: article.tag,
    col: article.tagColor,
    dt: date ? `${date} • ${read}` : read,
    title: article.title,
    excerpt: article.excerpt,
    href: `/edukasi/${article.slug}`,
    externalHref: article.externalHref,
  }
}

export const popularFirst = (a: StorefrontProduct, b: StorefrontProduct) =>
  Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) || (b.soldCount ?? 0) - (a.soldCount ?? 0)

/** Resolves Best Sellers products via `auto_popular` or `manual` `productIds` (pure, testable). */
export function resolveBestSellersState(
  config: BestSellersConfig,
  catalog: StorefrontProduct[]
): { config: BestSellersConfig; products: StorefrontProduct[] } {
  const resolved: BestSellersConfig = { ...config }
  if (!resolved.enabled) return { config: resolved, products: [] }

  const max = Math.min(Math.max(resolved.maxItems || 10, 1), 20)
  let products: StorefrontProduct[]
  if (resolved.selectionMode === "manual") {
    const byId = new Map(catalog.map((p) => [p.id, p]))
    products = resolved.productIds
      .map((id) => byId.get(id))
      .filter((p): p is StorefrontProduct => Boolean(p))
      .slice(0, max)
  } else {
    products = [...catalog].sort(popularFirst).slice(0, max)
  }
  return { config: resolved, products }
}

function resolveShowcaseProducts(item: CategoryShowcaseConfigItem, catalog: StorefrontProduct[]): StorefrontProduct[] {
  if (item.selectionMode === "manual") {
    const byId = new Map(catalog.map((p) => [p.id, p]))
    return dedupeAndCapShowcaseProducts([
      item.productIds.map((id) => byId.get(id)).filter((p): p is StorefrontProduct => Boolean(p)),
    ])
  }
  // Automatic mode always follows the showcase's main category (Kategori Utama).
  return dedupeAndCapShowcaseProducts([catalog.filter((p) => p.categorySlug === item.categorySlug).sort(popularFirst)])
}

export function resolveFeaturedCategories(
  config: FeaturedCategoriesConfig,
  categories: StorefrontCategory[]
): StorefrontCategory[] {
  const bySlug = new Map(categories.map((c) => [c.slug, c]))
  return byActiveSort(config.items)
    .map((item) => {
      const cat = bySlug.get(item.categorySlug)
      if (!cat) return null
      // Icon & accent color always follow the category itself (Admin > Kategori > Tampilan di Storefront).
      return { ...cat, name: item.labelOverride ?? cat.name }
    })
    .filter((c): c is StorefrontCategory => Boolean(c))
}

export const DEFAULT_HOMEPAGE_FOOTER = {
  paymentChannels: ["QRIS", "BCA VA", "Mandiri", "GoPay"],
  courierChannels: ["Gojek", "Grab", "JNE"],
  marketplaces: [] as Array<{ name: string; href: string; bgClass: string; badge: string }>,
}

const stripCmsMeta = <T extends { isActive?: boolean; sortOrder?: number }>(item: T) => {
  const { isActive: _a, sortOrder: _s, ...rest } = item
  return rest
}

/** Assembles the full public homepage payload from CMS sections + live Medusa catalog. */
export async function buildPublicHomepagePayload() {
  const [
    hero,
    pillars,
    featured,
    bestDeals,
    showcases,
    bestSellersCfg,
    edukasiSettings,
    catalog,
    categories,
    articles,
  ] = await Promise.all([
    getCmsSectionPayload("hero_slider"),
    getCmsSectionPayload("trust_pillars"),
    getCmsSectionPayload("featured_categories"),
    getCmsSectionPayload("best_deals"),
    getCmsSectionPayload("category_showcases"),
    getBestSellersConfig(),
    getEdukasiSettings(),
    loadPublishedProducts(),
    loadActiveCategories(),
    listCmsArticles({ status: "published", featured: true, limit: 3 }),
  ])

  const deals = resolveBestDealsState(bestDeals, catalog)
  const bestSellers = resolveBestSellersState(bestSellersCfg, catalog)

  return {
    heroSlides: byActiveSort<HeroSlideConfigItem>(hero.slides).map(stripCmsMeta),
    heroAutoplayMs: hero.autoplayMs,
    trustPillars: byActiveSort<TrustPillarConfigItem>(pillars.items).map(stripCmsMeta),
    categories: resolveFeaturedCategories(featured, categories),
    featuredCategoriesMeta: { heading: featured.heading, ctaLabel: featured.ctaLabel, ctaHref: featured.ctaHref },
    bestDealsConfig: deals.config,
    deals: deals.deals,
    bestSellers,
    edukasiSettings,
    showcases: byActiveSort(showcases.items).map((item) => ({
      id: item.id,
      sectionTitle: item.sectionTitle,
      kiker: item.kiker,
      bannerTitle: item.bannerTitle,
      bannerImage: item.bannerImage,
      categorySlug: item.categorySlug,
      variant: item.variant,
      kikerColor: item.kikerColor ?? null,
      titleColor: item.titleColor ?? null,
      buttonBgColor: item.buttonBgColor ?? null,
      buttonTextColor: item.buttonTextColor ?? null,
      ctaLabel: resolveShowcaseCtaLabel(item.ctaLabel),
      filterUrl: resolveShowcaseFilterUrl(item),
      products: resolveShowcaseProducts(item, catalog),
    })),
    healthTips: articles.items.map(mapArticleToHealthTip),
    footer: DEFAULT_HOMEPAGE_FOOTER,
  }
}

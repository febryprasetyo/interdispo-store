import type { MetadataRoute } from "next"
import { storefrontServerApi } from "@/lib/api/server"
import type { Product } from "@/lib/data/types"
import { getIndexability } from "@/lib/seo/site"
import { buildSitemapEntries, infoSlugsFromLinks } from "@/lib/seo/sitemap-entries"

export const dynamic = "force-dynamic"

const PAGE_SIZE = 100

async function fetchAllProducts(): Promise<Product[]> {
  const all: Product[] = []
  let offset = 0
  for (;;) {
    const page = await storefrontServerApi.getProducts({ limit: PAGE_SIZE, offset })
    if (!page.products.length) break // guard: count > 0 but empty page
    all.push(...page.products)
    offset += page.products.length
    if (offset >= page.count) break
  }
  return all
}

/** Fail closed: not indexable or any fetch error yields an empty sitemap. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    if (!(await getIndexability())) return []
    const [shell, categories, products, articles] = await Promise.all([
      storefrontServerApi.getCmsShell(),
      storefrontServerApi.getCategories(),
      fetchAllProducts(),
      storefrontServerApi.getCmsArticles(),
    ])
    const links = [
      ...(shell.headerNavLinks ?? []),
      ...(shell.footerServiceLinks ?? []),
      ...(shell.footerInfoLinks ?? []),
    ]
    return buildSitemapEntries({
      categories,
      products,
      articles: articles.items ?? [],
      infoSlugs: infoSlugsFromLinks(links),
    })
  } catch {
    return []
  }
}

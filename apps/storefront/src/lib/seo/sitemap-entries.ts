import type { MetadataRoute } from "next"
import type { CmsArticleRecord, StoreNavLinkItem } from "@/lib/api/types"
import type { Category, Product } from "@/lib/data/types"
import { categoryHref } from "@/lib/seo/category-href"
import { absoluteUrl } from "@/lib/seo/site"

export interface SitemapInput {
  categories: Category[]
  products: Product[]
  articles: CmsArticleRecord[]
  infoSlugs: string[]
}

const STATIC_PATHS = ["/", "/katalog", "/edukasi", "/lokasi-toko"]

/** Slugs of active `/info/<slug>` nav links (query/hash stripped, deduplicated). */
export function infoSlugsFromLinks(links: StoreNavLinkItem[]): string[] {
  const slugs = new Set<string>()
  for (const l of links) {
    if (!l.isActive || !l.href.startsWith("/info/")) continue
    const slug = l.href.slice("/info/".length).split(/[?#]/)[0].replace(/\/+$/, "")
    if (slug) slugs.add(slug)
  }
  return [...slugs]
}

export function buildSitemapEntries(input: SitemapInput): MetadataRoute.Sitemap {
  const seen = new Set<string>()
  const entries: MetadataRoute.Sitemap = []
  const add = (path: string, lastModified?: string) => {
    const url = absoluteUrl(path)
    if (seen.has(url)) return
    seen.add(url)
    entries.push(lastModified ? { url, lastModified } : { url })
  }

  STATIC_PATHS.forEach((p) => add(p))
  input.categories.forEach((c) => add(categoryHref(c.slug)))
  input.products.forEach((p) => add(`/produk/${encodeURIComponent(p.slug)}`))
  input.articles
    .filter((a) => a.status === "published")
    .forEach((a) => add(`/edukasi/${encodeURIComponent(a.slug)}`, a.updatedAt || undefined))
  input.infoSlugs.forEach((s) => add(`/info/${encodeURIComponent(s)}`))
  return entries
}

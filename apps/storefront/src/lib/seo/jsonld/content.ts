import type { CmsArticleRecord } from "@interdispo/shared-types"
import type { BreadcrumbItem } from "@/components/ui"
import { absoluteUrl } from "@/lib/seo/site"

export const SCHEMA_CONTEXT = "https://schema.org"
export const ORGANIZATION_ID_PATH = "/#organization"

export type JsonLdObject = Record<string, unknown>

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === "string") return value.trim() === ""
  if (Array.isArray(value)) return value.length === 0
  return false
}

/** Recursively drops undefined, null, empty strings and empty arrays so JSON-LD never carries blanks. */
export function compact<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((v) => compact(v)).filter((v) => !isEmpty(v)) as unknown as T
  }
  if (input && typeof input === "object") {
    const out: Record<string, unknown> = {}
    for (const [key, raw] of Object.entries(input as Record<string, unknown>)) {
      const value = compact(raw)
      if (!isEmpty(value)) out[key] = value
    }
    return out as T
  }
  return input
}

/** Prefix only site-relative paths; absolute (CDN) URLs are untouched. Empty input yields undefined. */
export function toAbsoluteMediaUrl(value: string | null | undefined): string | undefined {
  const v = value?.trim()
  if (!v) return undefined
  if (/^https?:\/\//i.test(v)) return v
  return v.startsWith("/") ? absoluteUrl(v) : absoluteUrl(`/${v}`)
}

export function organizationRef(): JsonLdObject {
  return { "@id": absoluteUrl(ORGANIZATION_ID_PATH) }
}

export function breadcrumbJsonLd(items: BreadcrumbItem[]): JsonLdObject {
  return compact({
    "@context": SCHEMA_CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: item.href ? toAbsoluteMediaUrl(item.href) : undefined,
    })),
  })
}

export function articleJsonLd(article: CmsArticleRecord, storeName: string): JsonLdObject {
  const url = absoluteUrl(`/edukasi/${article.slug}`)
  const author = article.authorName?.trim()
    ? { "@type": "Person", name: article.authorName }
    : { "@type": "Organization", name: storeName }
  return compact({
    "@context": SCHEMA_CONTEXT,
    "@type": "Article",
    headline: article.title,
    description: article.seoDescription ?? article.excerpt,
    image: toAbsoluteMediaUrl(article.coverImage),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    author,
    publisher: { "@type": "Organization", name: storeName, ...organizationRef() },
    mainEntityOfPage: url,
  })
}

export function faqJsonLd(items: { question: string; answer: string }[]): JsonLdObject | null {
  if (items.length === 0) return null
  return compact({
    "@context": SCHEMA_CONTEXT,
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  })
}

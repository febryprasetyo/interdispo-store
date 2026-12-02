import type { CmsArticleRecord, CmsArticleUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { markdownToHtml } from "./markdown-to-html"

export const ARTICLE_TAG_COLORS = [
  { value: "#014EA2", label: "Interdispo Blue" },
  { value: "#048987", label: "Clinical Teal" },
  { value: "#01244D", label: "Deep Navy" },
  { value: "#DD0E1A", label: "Merah Promo" },
]

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
}

/** ~200 words per minute, minimum 1 minute (input is plain text). */
export function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 200))
}

export function emptyArticle(): CmsArticleUpsertPayload {
  return {
    slug: "",
    title: "",
    tag: "EDUKASI",
    tagColor: "#014EA2",
    coverImage: "/images/hero-editorial.jpg",
    excerpt: "",
    contentMarkdown: "",
    contentHtml: "",
    readTimeMinutes: 1,
    externalHref: null,
    relatedProductIds: [],
    status: "draft",
    isFeatured: false,
    sortOrder: 10,
    publishedAt: null,
    authorName: "Tim Klinis Interdispo",
    seoTitle: null,
    seoDescription: null,
  }
}

export function articleToPayload(a: CmsArticleRecord): CmsArticleUpsertPayload {
  return {
    slug: a.slug,
    title: a.title,
    tag: a.tag,
    tagColor: a.tagColor,
    coverImage: a.coverImage,
    excerpt: a.excerpt,
    contentMarkdown: a.contentMarkdown,
    // Legacy Markdown articles are converted so they open in the WYSIWYG editor.
    contentHtml: a.contentHtml || (a.contentMarkdown ? markdownToHtml(a.contentMarkdown) : ""),
    readTimeMinutes: a.readTimeMinutes,
    externalHref: a.externalHref,
    relatedProductIds: a.relatedProductIds,
    status: a.status,
    isFeatured: a.isFeatured,
    sortOrder: a.sortOrder,
    publishedAt: a.publishedAt,
    authorName: a.authorName,
    seoTitle: a.seoTitle,
    seoDescription: a.seoDescription,
  }
}

/** Normalizes optional text fields to null before sending to the API. */
export function cleanArticlePayload(p: CmsArticleUpsertPayload): CmsArticleUpsertPayload {
  const blankToNull = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null)
  return {
    ...p,
    slug: p.slug.trim(),
    title: p.title.trim(),
    tag: p.tag.trim().toUpperCase(),
    externalHref: blankToNull(p.externalHref),
    seoTitle: blankToNull(p.seoTitle),
    seoDescription: blankToNull(p.seoDescription),
  }
}

export function validateArticleDraft(p: CmsArticleUpsertPayload): string | null {
  if (!p.title.trim()) return "Judul artikel wajib diisi."
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) || p.slug.length < 3) return "Slug minimal 3 karakter: huruf kecil, angka, dan tanda hubung."
  if (!p.excerpt.trim()) return "Ringkasan wajib diisi."
  if (!p.tag.trim()) return "Tag wajib diisi."
  const hasBody = Boolean(p.contentHtml && p.contentHtml.replace(/<[^>]*>/g, "").trim()) || /<img\b/i.test(p.contentHtml ?? "")
  if (!hasBody && !p.externalHref) return "Isi artikel atau tautan eksternal wajib diisi."
  return null
}

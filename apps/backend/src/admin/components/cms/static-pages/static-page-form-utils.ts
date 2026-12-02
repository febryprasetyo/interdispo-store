import type { StaticPageRecord, StaticPageUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }

export function slugifyStaticPage(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
}

export function emptyStaticPage(): StaticPageUpsertPayload {
  return {
    slug: "",
    title: "",
    badge: "INFORMASI RESMI",
    contentHtml: "",
    seoTitle: null,
    seoDescription: null,
    status: "draft",
  }
}

export function staticPageToPayload(p: StaticPageRecord): StaticPageUpsertPayload {
  return {
    slug: p.slug,
    title: p.title,
    badge: p.badge,
    contentHtml: p.contentHtml ?? "",
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    status: p.status,
  }
}

export function cleanStaticPagePayload(p: StaticPageUpsertPayload): StaticPageUpsertPayload {
  const blankToNull = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null)
  return {
    ...p,
    slug: p.slug.trim(),
    title: p.title.trim(),
    badge: blankToNull(p.badge),
    seoTitle: blankToNull(p.seoTitle),
    seoDescription: blankToNull(p.seoDescription),
  }
}

export function validateStaticPageDraft(p: StaticPageUpsertPayload): string | null {
  if (!p.title.trim()) return "Judul halaman wajib diisi."
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) || p.slug.length < 3) {
    return "Slug minimal 3 karakter: huruf kecil, angka, dan tanda hubung."
  }
  const hasBody = Boolean(p.contentHtml && p.contentHtml.replace(/<[^>]*>/g, "").trim()) || /<img\b/i.test(p.contentHtml ?? "")
  if (!hasBody) return "Konten halaman wajib diisi."
  return null
}

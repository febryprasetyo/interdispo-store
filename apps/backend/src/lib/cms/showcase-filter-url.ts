/**
 * Pure helpers for the Category Showcase "Lihat Semua" / banner button link.
 * Kept dependency-free so the Admin bundle can import it for its live preview.
 */

export interface ShowcaseFilterParamsInput {
  sort?: string | null
  izin?: string | null
  inStock?: boolean | null
  q?: string | null
}

export const SHOWCASE_DEFAULT_CTA_LABEL = "LIHAT PRODUK"

const OVERRIDE_PATTERN = /^\/katalog(?:[?#][^\s]*)?$/

/** True for a relative `/katalog` or `/katalog?...` link (no scheme, no host, no spaces). */
export function isValidShowcaseFilterOverride(value: string): boolean {
  return OVERRIDE_PATTERN.test(value.trim())
}

/** Builds `/katalog?kategori=<slug>&...` from builder params (only non-default params are added). */
export function buildShowcaseFilterUrl(categorySlug: string, params?: ShowcaseFilterParamsInput | null): string {
  const qs = new URLSearchParams()
  if (categorySlug) qs.set("kategori", categorySlug)
  const q = params?.q?.trim()
  if (q) qs.set("q", q)
  if (params?.sort && params.sort !== "popular") qs.set("sort", params.sort)
  if (params?.izin === "akd" || params?.izin === "akl") qs.set("izin", params.izin)
  if (params?.inStock) qs.set("inStock", "true")
  const query = qs.toString()
  return query ? `/katalog?${query}` : "/katalog"
}

/** Final link for a showcase: valid manual override wins, otherwise the builder result. */
export function resolveShowcaseFilterUrl(item: {
  categorySlug: string
  filterParams?: ShowcaseFilterParamsInput | null
  filterUrlOverride?: string | null
}): string {
  const override = item.filterUrlOverride?.trim()
  if (override && isValidShowcaseFilterOverride(override)) return override
  return buildShowcaseFilterUrl(item.categorySlug, item.filterParams)
}

/** Banner button text with the legacy default. */
export function resolveShowcaseCtaLabel(label?: string | null): string {
  return label?.trim() || SHOWCASE_DEFAULT_CTA_LABEL
}

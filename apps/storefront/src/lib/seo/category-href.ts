type RawSearchParams = Record<string, string | string[] | undefined>

/** Clean, indexable category URL: `/katalog/<slug>` plus any remaining filter params. */
export function categoryHref(slug: string, params?: URLSearchParams): string {
  const base = `/katalog/${encodeURIComponent(slug)}`
  const qs = params?.toString()
  return qs ? `${base}?${qs}` : base
}

/** Converts Next.js page `searchParams` into URLSearchParams (repeated keys kept). */
export function toUrlSearchParams(searchParams: RawSearchParams): URLSearchParams {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(searchParams)) {
    if (value === undefined) continue
    for (const v of Array.isArray(value) ? value : [value]) params.append(key, v)
  }
  return params
}

/** Legacy catalog query (`kategori=x&...`) → `/katalog/x?...`; null when there is no category. */
export function legacyCatalogRedirect(searchParams: RawSearchParams): string | null {
  const params = toUrlSearchParams(searchParams)
  const slug = params.get("kategori")?.trim()
  // Dot segments would resolve outside /katalog/ ("/katalog/.." → "/").
  if (!slug || slug === "." || slug === "..") return null
  params.delete("kategori")
  return categoryHref(slug, params)
}

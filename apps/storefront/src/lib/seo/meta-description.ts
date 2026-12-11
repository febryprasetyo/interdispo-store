export const META_DESCRIPTION_MAX = 160

/**
 * Normalizes free text (e.g. product descriptions with line breaks and bullet lists)
 * into a single-line meta description, truncated at a word boundary.
 */
export function toMetaDescription(text: string, max = META_DESCRIPTION_MAX): string {
  const flat = text
    .split(/\n+/)
    .map((line) => line.replace(/^\s*[-*•]\s+/, "").trim())
    .filter(Boolean)
    .map((line, i, all) => (i < all.length - 1 && !/[.!?:;]$/.test(line) ? `${line}.` : line))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()

  if (flat.length <= max) return flat
  const cut = flat.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(" ")
  const base = (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s.,;:—-]+$/, "")
  return `${base}…`
}

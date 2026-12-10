export type ExpandedKey = string | null

/** Opening a row closes the others; clicking the open row closes it. */
export function toggleExpanded(current: ExpandedKey, key: string): ExpandedKey {
  return current === key ? null : key
}

/** A newly added item is opened. */
export function expandedAfterAdd(newKey: string): ExpandedKey {
  return newKey
}

/** Removing the open item closes it; removing another keeps the current one. */
export function expandedAfterRemove(current: ExpandedKey, removedKey: string): ExpandedKey {
  return current === removedKey ? null : current
}

/** Which move directions are available for the item at `index` within a list of `total` items. */
export function moveBounds(index: number, total: number): { up: boolean; down: boolean } {
  return { up: index > 0, down: index < total - 1 }
}

/**
 * One-line summary: whitespace collapsed, cut at `max` chars on a word boundary when possible, "…" appended.
 */
export function summarizeText(text: string | null | undefined, max = 80): string {
  const normalized = (text ?? "").replace(/\s+/g, " ").trim()
  if (normalized.length <= max) return normalized

  const lastSpace = normalized.slice(0, max + 1).lastIndexOf(" ")
  const cut = lastSpace > 0 ? normalized.slice(0, lastSpace) : normalized.slice(0, max)
  return cut.trimEnd() + "…"
}

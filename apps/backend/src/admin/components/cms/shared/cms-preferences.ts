export const PREVIEW_PREF_KEY = "interdispo.cms.previewHidden"

type ReadStore = Pick<Storage, "getItem">
type WriteStore = Pick<Storage, "setItem"> & Partial<Pick<Storage, "removeItem">>

/** localStorage-safe read; any storage error or non-"1" value -> false. */
export function readPreviewHidden(storage: ReadStore | null): boolean {
  if (!storage) return false
  try {
    return storage.getItem(PREVIEW_PREF_KEY) === "1"
  } catch {
    return false
  }
}

/** Stores "1" when hidden, removes the key otherwise. Storage errors are swallowed. */
export function writePreviewHidden(storage: WriteStore | null, hidden: boolean): void {
  if (!storage) return
  try {
    if (hidden) storage.setItem(PREVIEW_PREF_KEY, "1")
    else if (storage.removeItem) storage.removeItem(PREVIEW_PREF_KEY)
    else storage.setItem(PREVIEW_PREF_KEY, "0")
  } catch {
    /* storage unavailable: preference is per-session only */
  }
}

/** `?bagian=` value if it is one of `keys`, else `fallback`. */
export function tabFromSearch(search: string, keys: string[], fallback: string): string {
  const value = new URLSearchParams(search).get("bagian")
  return value && keys.includes(value) ? value : fallback
}

/** Returns `search` with `bagian` set to `key`, other params kept. */
export function searchWithTab(search: string, key: string): string {
  const params = new URLSearchParams(search)
  params.set("bagian", key)
  return `?${params.toString()}`
}

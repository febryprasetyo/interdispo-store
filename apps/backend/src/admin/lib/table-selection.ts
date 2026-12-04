/**
 * Row selection for `AdminDataTable` (TDD §3.6). Selection is a list of row ids, so it
 * survives pagination: page-level actions only add or remove the ids of that page.
 */

export type TableSelectionAction =
  | { type: "toggle"; id: string }
  | { type: "togglePage"; ids: string[] }
  | { type: "set"; ids: string[] }
  | { type: "clear" }

export type PageSelectionState = "none" | "some" | "all"

export function pageSelectionState(selected: readonly string[], pageIds: readonly string[]): PageSelectionState {
  if (pageIds.length === 0) return "none"
  const chosen = new Set(selected)
  const count = pageIds.filter((id) => chosen.has(id)).length
  if (count === 0) return "none"
  return count === pageIds.length ? "all" : "some"
}

export function tableSelectionReducer(state: readonly string[], action: TableSelectionAction): string[] {
  switch (action.type) {
    case "toggle":
      return state.includes(action.id) ? state.filter((id) => id !== action.id) : [...state, action.id]
    case "togglePage": {
      if (pageSelectionState(state, action.ids) === "all") {
        const page = new Set(action.ids)
        return state.filter((id) => !page.has(id))
      }
      const chosen = new Set(state)
      return [...state, ...action.ids.filter((id) => !chosen.has(id))]
    }
    case "set":
      return [...new Set(action.ids)]
    case "clear":
      return []
  }
}

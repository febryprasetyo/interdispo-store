import { expandedAfterAdd, expandedAfterRemove, moveBounds, summarizeText, toggleExpanded } from "../../src/admin/components/cms/shared/cms-list-state"

describe("toggleExpanded", () => {
  it("opens a closed row", () => expect(toggleExpanded(null, "a")).toBe("a"))
  it("switches to another row", () => expect(toggleExpanded("a", "b")).toBe("b"))
  it("closes the open row", () => expect(toggleExpanded("a", "a")).toBeNull())
})
it("opens a newly added item", () => expect(expandedAfterAdd("n1")).toBe("n1"))
describe("expandedAfterRemove", () => {
  it("closes when the open item is removed", () => expect(expandedAfterRemove("a", "a")).toBeNull())
  it("keeps the open item when another is removed", () => expect(expandedAfterRemove("a", "b")).toBe("a"))
})
describe("moveBounds", () => {
  it("first item cannot move up", () => expect(moveBounds(0, 3)).toEqual({ up: false, down: true }))
  it("last item cannot move down", () => expect(moveBounds(2, 3)).toEqual({ up: true, down: false }))
  it("single item cannot move", () => expect(moveBounds(0, 1)).toEqual({ up: false, down: false }))
})
describe("summarizeText", () => {
  it("collapses whitespace and newlines", () => expect(summarizeText("  Halo \n  dunia  ")).toBe("Halo dunia"))
  it("returns empty for null/blank", () => { expect(summarizeText(null)).toBe(""); expect(summarizeText("   ")).toBe("") })
  it("keeps short text intact", () => expect(summarizeText("Pendek", 80)).toBe("Pendek"))
  it("cuts on a word boundary with ellipsis", () => expect(summarizeText("satu dua tiga empat", 12)).toBe("satu dua…"))
  it("hard-cuts a single long word", () => expect(summarizeText("a".repeat(20), 10)).toBe("a".repeat(10) + "…"))
})

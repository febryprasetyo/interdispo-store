import { pageSelectionState, tableSelectionReducer } from "../../src/admin/lib/table-selection"

const PAGE_1 = ["a", "b", "c"]
const PAGE_2 = ["d", "e"]

describe("tableSelectionReducer", () => {
  it("toggles a single row on and off", () => {
    const on = tableSelectionReducer([], { type: "toggle", id: "a" })
    expect(on).toEqual(["a"])
    expect(tableSelectionReducer(on, { type: "toggle", id: "a" })).toEqual([])
  })

  it("selects every row of the page when none or some are selected", () => {
    expect(tableSelectionReducer([], { type: "togglePage", ids: PAGE_1 })).toEqual(["a", "b", "c"])
    expect(tableSelectionReducer(["b"], { type: "togglePage", ids: PAGE_1 })).toEqual(["b", "a", "c"])
  })

  it("clears the page when all of its rows are selected", () => {
    expect(tableSelectionReducer(["a", "b", "c"], { type: "togglePage", ids: PAGE_1 })).toEqual([])
  })

  it("keeps selections from other pages when toggling the current page", () => {
    const page1 = tableSelectionReducer([], { type: "togglePage", ids: PAGE_1 })
    const both = tableSelectionReducer(page1, { type: "togglePage", ids: PAGE_2 })
    expect(both).toEqual(["a", "b", "c", "d", "e"])
    expect(tableSelectionReducer(both, { type: "togglePage", ids: PAGE_2 })).toEqual(["a", "b", "c"])
  })

  it("clears everything and replaces the selection", () => {
    expect(tableSelectionReducer(["a", "d"], { type: "clear" })).toEqual([])
    expect(tableSelectionReducer(["a"], { type: "set", ids: ["d", "d", "e"] })).toEqual(["d", "e"])
  })

  it("does not mutate the previous state", () => {
    const prev = Object.freeze(["a"]) as string[]
    expect(() => tableSelectionReducer(prev, { type: "toggle", id: "b" })).not.toThrow()
    expect(prev).toEqual(["a"])
  })
})

describe("pageSelectionState", () => {
  it("reports none, some or all for the header checkbox", () => {
    expect(pageSelectionState([], PAGE_1)).toBe("none")
    expect(pageSelectionState(["a", "d"], PAGE_1)).toBe("some")
    expect(pageSelectionState(["a", "b", "c", "d"], PAGE_1)).toBe("all")
  })

  it("treats an empty page as none", () => {
    expect(pageSelectionState(["a"], [])).toBe("none")
  })
})

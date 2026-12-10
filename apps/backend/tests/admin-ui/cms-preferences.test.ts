import { readPreviewHidden, writePreviewHidden, tabFromSearch, searchWithTab } from "../../src/admin/components/cms/shared/cms-preferences"

const store = (v: string | null) => ({ getItem: () => v })

describe("cms-preferences", () => {
  it("hidden only for '1'", () => { expect(readPreviewHidden(store("1"))).toBe(true); expect(readPreviewHidden(store("yes"))).toBe(false) })
  it("false when storage is null or throws", () => {
    expect(readPreviewHidden(null)).toBe(false)
    expect(readPreviewHidden({ getItem: () => { throw new Error("blocked") } })).toBe(false)
  })
  it("write swallows storage errors", () => expect(() => writePreviewHidden({ setItem: () => { throw new Error("quota") } }, true)).not.toThrow())
  it("reads a known tab", () => expect(tabFromSearch("?bagian=faq", ["header", "faq"], "header")).toBe("faq"))
  it("falls back on unknown or missing tab", () => {
    expect(tabFromSearch("?bagian=zzz", ["header", "faq"], "header")).toBe("header")
    expect(tabFromSearch("", ["header"], "header")).toBe("header")
  })
  it("sets bagian and keeps other params", () => expect(searchWithTab("?x=1&bagian=header", "faq")).toBe("?x=1&bagian=faq"))
})

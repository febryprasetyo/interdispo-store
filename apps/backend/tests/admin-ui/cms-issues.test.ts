import { itemIndexesWithIssues, tabForIssues } from "../../src/admin/components/cms/shared/cms-issues"

const tabs = [
  { key: "header", pathPrefixes: ["header"] },
  { key: "gudang", pathPrefixes: ["warehouseCard"] },
  { key: "faq", pathPrefixes: ["faqSection"] },
]
describe("cms-issues", () => {
  it("finds the tab of the first matching issue in tab order", () =>
    expect(tabForIssues([{ path: "faqSection.items.2.answer", message: "x" }, { path: "warehouseCard.address", message: "y" }], tabs)).toBe("gudang"))
  it("matches whole path segments only", () =>
    expect(tabForIssues([{ path: "faqSectionX.a", message: "x" }], tabs)).toBeNull())
  it("null when no issues", () => expect(tabForIssues([], tabs)).toBeNull())
  it("lists item indexes under a list path, sorted and unique", () =>
    expect(itemIndexesWithIssues([
      { path: "faqSection.items.3.answer", message: "a" },
      { path: "faqSection.items.1.question", message: "b" },
      { path: "faqSection.items.3.question", message: "c" },
      { path: "faqSection.heading", message: "d" },
    ], "faqSection.items")).toEqual([1, 3]))
  it("ignores non-numeric segments after the list path", () =>
    expect(itemIndexesWithIssues([{ path: "faqSection.items.abc", message: "a" }], "faqSection.items")).toEqual([]))
})

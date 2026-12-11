import { describe, expect, it } from "vitest"
import { toMetaDescription } from "@/lib/seo/meta-description"

describe("toMetaDescription", () => {
  it("collapses newlines, bullets and repeated whitespace", () => {
    expect(toMetaDescription("Topi medis.\n\n- Bahan non woven\n- Sekali pakai")).toBe(
      "Topi medis. Bahan non woven. Sekali pakai"
    )
  })

  it("keeps short text unchanged", () => {
    expect(toMetaDescription("Plester kertas medis.")).toBe("Plester kertas medis.")
  })

  it("truncates at a word boundary with an ellipsis within the limit", () => {
    const out = toMetaDescription("kata ".repeat(80))
    expect(out.length).toBeLessThanOrEqual(160)
    expect(out.endsWith("…")).toBe(true)
    expect(out).not.toMatch(/\s…$/)
  })

  it("returns empty string for blank input", () => {
    expect(toMetaDescription("  \n ")).toBe("")
  })
})

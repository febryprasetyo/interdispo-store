import { contrastRatio } from "../../src/admin/lib/color-contrast"
import { readTokenBlocks, resolveToken } from "./helpers/token-css"

describe("contrastRatio", () => {
  it("returns 21 for black on white and 1 for identical colors", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1)
    expect(contrastRatio("#014ea2", "#014ea2")).toBeCloseTo(1, 5)
  })

  it("is symmetric and accepts 3-digit hex", () => {
    expect(contrastRatio("#fff", "#014EA2")).toBeCloseTo(contrastRatio("#014ea2", "#ffffff"), 5)
  })

  it("rejects non-hex input", () => {
    expect(() => contrastRatio("rgba(0,0,0,1)", "#fff")).toThrow()
  })
})

/** Text/background pairs from TDD §6.1 that must reach WCAG AA (4.5:1) in both modes. */
const PAIRS: Array<[string, string]> = [
  ["--fg-base", "--bg-base"],
  ["--fg-base", "--bg-subtle"],
  ["--fg-subtle", "--bg-base"],
  ["--fg-subtle", "--bg-component"],
  ["--fg-interactive", "--bg-base"],
  ["--fg-error", "--bg-base"],
  ["--fg-on-inverted", "--button-inverted"],
  ["--fg-on-color", "--button-danger"],
  ["--id-heading", "--bg-base"],
  ...["green", "orange", "red", "blue", "neutral"].map(
    (tone) => [`--tag-${tone}-text`, `--tag-${tone}-bg`] as [string, string]
  ),
]

describe("token contrast (WCAG AA)", () => {
  const { light, dark } = readTokenBlocks()

  it.each(PAIRS)("light: %s on %s >= 4.5", (fg, bg) => {
    expect(contrastRatio(resolveToken(fg, light), resolveToken(bg, light))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(PAIRS)("dark: %s on %s >= 4.5", (fg, bg) => {
    expect(contrastRatio(resolveToken(fg, dark, light), resolveToken(bg, dark, light))).toBeGreaterThanOrEqual(4.5)
  })
})

import path from "node:path"

type Counts = Record<string, number>
type GuardModule = {
  RULE_IDS: string[]
  scanSource: (relPath: string, source: string) => Counts
  compareWithBaseline: (
    current: Record<string, Counts>,
    baseline: { files: Record<string, Counts> }
  ) => { regressions: Array<{ file: string; rule: string; before: number; after: number }> }
  findViolations: (current: Record<string, Counts>) => Array<{ file: string; rule: string; count: number }>
  normalizeScope: (scope: string) => string
}

// Pure rule logic lives in a CJS module shared with the CLI (scripts/check-admin-ui.mjs).
const GUARD_PATH = path.resolve(__dirname, "../../../../scripts/check-admin-ui.rules.cjs")
// eslint-disable-next-line @typescript-eslint/no-require-imports
const guard = require(GUARD_PATH) as GuardModule

const TSX = "components/example/example.tsx"

function countOf(relPath: string, source: string, rule: string): number {
  return guard.scanSource(relPath, source)[rule] ?? 0
}

describe("check-admin-ui rules", () => {
  it("exposes the nine rules from TDD §5.2", () => {
    expect([...guard.RULE_IDS].sort()).toEqual(
      [
        "class-contains-selector",
        "gradient",
        "heavy-radius",
        "hex-color",
        "important",
        "inline-style-color",
        "pulse",
        "tiny-text",
        "uppercase-label",
      ].sort()
    )
  })

  it("hex-color: flags hex literals, skips excluded content files and styles", () => {
    expect(countOf(TSX, `const c = "#014EA2"; const d = '#fff'`, "hex-color")).toBe(2)
    expect(countOf(TSX, `const c = "var(--fg-base)"`, "hex-color")).toBe(0)
    expect(countOf("lib/print-labels-html.ts", `"#000000"`, "hex-color")).toBe(0)
    expect(countOf("components/shipping/code128-svg.ts", `"#000"`, "hex-color")).toBe(0)
    expect(countOf("components/cms/showcase-colors.ts", `"#05b2b0"`, "hex-color")).toBe(0)
    expect(countOf("styles/tokens.css", `--bg-base: #FFFFFF;`, "hex-color")).toBe(0)
  })

  it("inline-style-color: counts style blocks that set color/background/border", () => {
    const positive = `<div style={{ color: "red" }} /><p style={{ padding: 4, backgroundColor: x }} /><b style={{ borderColor: y }} />`
    expect(countOf(TSX, positive, "inline-style-color")).toBe(3)
    expect(countOf(TSX, `<div style={{ width: 120, gridTemplateColumns: "1fr" }} />`, "inline-style-color")).toBe(0)
    expect(countOf("lib/format.ts", `const s = { style: { color: "red" } }`, "inline-style-color")).toBe(0)
  })

  it("tiny-text: flags arbitrary sub-scale sizes only", () => {
    expect(countOf(TSX, `className="text-[11px] text-[10px] text-[12.5px]"`, "tiny-text")).toBe(3)
    expect(countOf(TSX, `className="text-[12px] text-[14px] txt-small"`, "tiny-text")).toBe(0)
  })

  it("uppercase-label: flags uppercase and wide tracking", () => {
    expect(countOf(TSX, `className="uppercase tracking-wider"`, "uppercase-label")).toBe(2)
    expect(countOf(TSX, `className="tracking-wide"`, "uppercase-label")).toBe(1)
    expect(countOf(TSX, `className="tracking-tight normal-case"`, "uppercase-label")).toBe(0)
  })

  it("gradient: flags linear-gradient anywhere under admin", () => {
    expect(countOf(TSX, `background: "linear-gradient(135deg, a, b)"`, "gradient")).toBe(1)
    expect(countOf("styles/interdispo-admin.css", `background: linear-gradient(a, b);`, "gradient")).toBe(1)
    expect(countOf(TSX, `background: "var(--bg-base)"`, "gradient")).toBe(0)
  })

  it("pulse: flags animate-pulse except in the skeleton component", () => {
    expect(countOf(TSX, `className="animate-pulse"`, "pulse")).toBe(1)
    expect(countOf("components/ui/admin-skeleton.tsx", `className="animate-pulse"`, "pulse")).toBe(0)
    expect(countOf(TSX, `className="animate-spin"`, "pulse")).toBe(0)
  })

  it("heavy-radius: flags rounded-xl and rounded-2xl", () => {
    expect(countOf(TSX, `className="rounded-xl" className="rounded-2xl"`, "heavy-radius")).toBe(2)
    expect(countOf(TSX, `className="rounded-md rounded-lg rounded-full"`, "heavy-radius")).toBe(0)
  })

  it("important and class-contains-selector: only inside styles", () => {
    const css = `[class*="bg-ui-bg-base"] { background: red !important; }`
    expect(countOf("styles/interdispo-admin.css", css, "important")).toBe(1)
    expect(countOf("styles/interdispo-admin.css", css, "class-contains-selector")).toBe(1)
    expect(countOf("styles/tokens.css", `:root:root { --bg-base: #fff; }`, "important")).toBe(0)
    expect(countOf(TSX, `const s = "[class*=x] !important"`, "important")).toBe(0)
    expect(countOf(TSX, `const s = "[class*=x] !important"`, "class-contains-selector")).toBe(0)
  })

  it("omits rules with zero hits from the result", () => {
    expect(guard.scanSource(TSX, `export const x = 1`)).toEqual({})
  })
})

describe("check-admin-ui baseline comparison", () => {
  const baseline = {
    files: {
      "components/a.tsx": { "hex-color": 3, "tiny-text": 1 },
      "components/b.tsx": { "heavy-radius": 2 },
    },
  }

  it("passes when counts stay equal or drop", () => {
    const current = {
      "components/a.tsx": { "hex-color": 2, "tiny-text": 1 },
      "components/b.tsx": {},
    }
    expect(guard.compareWithBaseline(current, baseline).regressions).toEqual([])
  })

  it("fails when a file's count for a rule goes up", () => {
    const current = { "components/a.tsx": { "hex-color": 4, "tiny-text": 1 } }
    expect(guard.compareWithBaseline(current, baseline).regressions).toEqual([
      { file: "components/a.tsx", rule: "hex-color", before: 3, after: 4 },
    ])
  })

  it("fails when an existing file gains a rule it did not have", () => {
    const current = { "components/b.tsx": { "heavy-radius": 2, gradient: 1 } }
    expect(guard.compareWithBaseline(current, baseline).regressions).toEqual([
      { file: "components/b.tsx", rule: "gradient", before: 0, after: 1 },
    ])
  })

  it("fails when a new file has any violation", () => {
    const current = { "components/new.tsx": { pulse: 1 } }
    expect(guard.compareWithBaseline(current, baseline).regressions).toEqual([
      { file: "components/new.tsx", rule: "pulse", before: 0, after: 1 },
    ])
  })

  it("strict mode lists every remaining violation", () => {
    const current = { "components/a.tsx": { "hex-color": 2 }, "components/c.tsx": {} }
    expect(guard.findViolations(current)).toEqual([
      { file: "components/a.tsx", rule: "hex-color", count: 2 },
    ])
  })

  it("normalizes --scope given repo-relative or admin-relative", () => {
    expect(guard.normalizeScope("apps/backend/src/admin/components/ui/")).toBe("components/ui")
    expect(guard.normalizeScope("components/overview")).toBe("components/overview")
    expect(guard.normalizeScope("./routes/cms")).toBe("routes/cms")
  })
})

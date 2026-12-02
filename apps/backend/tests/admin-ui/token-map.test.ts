import { hexLiterals, readTokenBlocks, storefrontPalette } from "./helpers/token-css"

/** Medusa UI tokens remapped in Fase 1 (TDD §1.2). Each needs a light and a dark value. */
const MEDUSA_TOKENS = [
  "--bg-base", "--bg-base-hover", "--bg-base-pressed",
  "--bg-subtle", "--bg-subtle-hover", "--bg-subtle-pressed",
  "--bg-component", "--bg-component-hover", "--bg-component-pressed",
  "--bg-field", "--bg-field-hover", "--bg-field-component", "--bg-field-component-hover",
  "--bg-highlight", "--bg-highlight-hover", "--bg-interactive",
  "--bg-disabled", "--bg-switch-off", "--bg-switch-off-hover", "--bg-overlay",
  "--border-base", "--border-strong", "--border-interactive", "--border-error", "--border-danger",
  "--border-menu-top", "--border-menu-bot",
  "--fg-base", "--fg-subtle", "--fg-muted", "--fg-disabled",
  "--fg-interactive", "--fg-interactive-hover", "--fg-error", "--fg-on-color", "--fg-on-inverted",
  "--button-inverted", "--button-inverted-hover", "--button-inverted-pressed",
  "--button-neutral", "--button-neutral-hover", "--button-neutral-pressed",
  "--button-transparent-hover", "--button-transparent-pressed",
  "--button-danger", "--button-danger-hover", "--button-danger-pressed",
  "--contrast-bg-base", "--contrast-bg-base-hover", "--contrast-bg-base-pressed", "--contrast-bg-subtle",
  "--contrast-border-top",
  "--borders-focus", "--borders-interactive-with-active", "--borders-interactive-with-focus",
  "--borders-interactive-with-shadow", "--buttons-inverted", "--buttons-inverted-focus",
  "--buttons-neutral-focus", "--buttons-danger-focus", "--details-switch-background-focus",
  "--details-contrast-on-bg-interactive",
  ...["green", "orange", "red", "blue", "neutral", "purple"].flatMap((tone) =>
    ["bg", "bg-hover", "text", "icon", "border"].map((part) => `--tag-${tone}-${part}`)
  ),
]

/** Brand tokens for the custom UI kit (TDD §1.3). */
const BRAND_TOKENS = ["--id-heading", "--id-brand-navy", "--id-brand-teal", "--id-brand-teal-light", "--id-brand-sky"]

/** Legacy --id-* names still used by code; must alias Medusa/brand tokens (TDD §1.4). */
const LEGACY_ALIASES = [
  "--id-canvas", "--id-surface", "--id-surface-subtle", "--id-border", "--id-text", "--id-text-muted",
  "--id-primary", "--id-primary-hover", "--id-on-primary", "--id-tint", "--id-table-head", "--id-teal", "--id-sky",
  "--id-badge-teal-bg", "--id-badge-teal-border", "--id-badge-blue-border",
  // used in code but never defined before Fase 1
  "--id-bg-surface", "--id-surface-muted", "--id-primary-soft",
  "--id-success", "--id-success-soft", "--id-success-border",
  "--id-warning", "--id-warning-soft", "--id-warning-border",
  "--id-danger", "--id-danger-soft", "--id-danger-border",
]

/** Light-mode derivations allowed beyond the storefront palette (TDD §1.2 "Asal storefront"). */
const DERIVED_LIGHT = [
  "#f1f5f9", "#cbd5e1", "#94a3b8", "#64748b", "#475569", "#334155", "#1e293b", "#0f172a", // slate
  "#013c7e", "#e3eefa", // primary-hover, tint -4%
  "#bbf7d0", "#fffbeb", "#fde68a", "#fef2f2", "#fecaca", "#bfdbfe", // tag bg/border
  "#b91c1c", "#991b1b", // danger hover/pressed
]

/** Dark-mode shadow tokens whose Medusa default carries a zinc ring (rgba(39,39,42)); light defaults are neutral. */
const DARK_SHADOW_TOKENS = [
  "--elevation-card-rest", "--elevation-card-hover", "--elevation-code-block", "--borders-base", "--buttons-neutral",
]

describe("tokens.css mapping", () => {
  const { light, dark } = readTokenBlocks()

  it.each(MEDUSA_TOKENS)("%s has a light and a dark value", (token) => {
    expect(light[token]).toBeDefined()
    expect(dark[token]).toBeDefined()
  })

  it.each(BRAND_TOKENS)("%s has a light and a dark value", (token) => {
    expect(light[token]).toBeDefined()
    expect(dark[token]).toBeDefined()
  })

  it.each(LEGACY_ALIASES)("%s is an alias of another token", (token) => {
    expect(light[token]).toMatch(/^var\(--[a-z0-9-]+\)$/)
  })

  it.each(DARK_SHADOW_TOKENS)("dark %s is redefined with a slate ring", (token) => {
    expect(dark[token]).toBeDefined()
    expect(dark[token]).toContain("#1e293b")
  })

  it("purple tags reuse the blue tag tokens", () => {
    for (const part of ["bg", "bg-hover", "text", "icon", "border"]) {
      expect(light[`--tag-purple-${part}`]).toBe(`var(--tag-blue-${part})`)
    }
  })

  it("every light hex comes from the storefront palette or the documented derivations", () => {
    const allowed = new Set([...storefrontPalette(), ...DERIVED_LIGHT])
    const offenders = Object.entries(light).flatMap(([token, value]) =>
      hexLiterals(value).filter((hex) => !allowed.has(hex)).map((hex) => `${token}: ${hex}`)
    )
    expect(offenders).toEqual([])
  })

  it("no Medusa default blue (#3b82f6) or zinc button black remains", () => {
    const all = [...Object.values(light), ...Object.values(dark)].join(" ").toLowerCase()
    expect(all).not.toMatch(/#3b82f6|59,\s*130,\s*246|#27272a|39,\s*39,\s*42/)
  })
})

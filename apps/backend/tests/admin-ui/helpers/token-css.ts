import fs from "node:fs"
import path from "node:path"

export const REPO_ROOT = path.resolve(__dirname, "../../../../..")
export const TOKENS_CSS = path.join(REPO_ROOT, "apps/backend/src/admin/styles/tokens.css")
export const STOREFRONT_CSS = path.join(REPO_ROOT, "apps/storefront/src/app/globals.css")

export type TokenBlock = Record<string, string>

const LIGHT_SELECTOR = ":root:root"
const DARK_SELECTOR = ".dark.dark,\n:root:root.dark"

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "")
}

function parseDeclarations(body: string): TokenBlock {
  const out: TokenBlock = {}
  for (const m of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    out[m[1]] = m[2].replace(/\s+/g, " ").trim()
  }
  return out
}

function extractBlock(css: string, selector: string): TokenBlock {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) throw new Error(`Selector block not found: ${JSON.stringify(selector)}`)
  const open = css.indexOf("{", start)
  const close = css.indexOf("}", open)
  return parseDeclarations(css.slice(open + 1, close))
}

/** Light and dark token blocks of tokens.css (light = `:root:root`, dark = `.dark.dark, :root:root.dark`). */
export function readTokenBlocks(): { light: TokenBlock; dark: TokenBlock } {
  const css = stripComments(fs.readFileSync(TOKENS_CSS, "utf8"))
  return { light: extractBlock(css, LIGHT_SELECTOR), dark: extractBlock(css, DARK_SELECTOR) }
}

/** Resolve `var(--x)` chains; dark falls back to light, like the cascade on <html class="dark">. */
export function resolveToken(name: string, block: TokenBlock, fallback: TokenBlock = {}, depth = 0): string {
  if (depth > 10) throw new Error(`var() cycle at ${name}`)
  const raw = block[name] ?? fallback[name]
  if (raw === undefined) throw new Error(`Token not defined: ${name}`)
  const ref = raw.match(/^var\((--[a-z0-9-]+)\)$/)
  return ref ? resolveToken(ref[1], block, fallback, depth + 1) : raw
}

export function hexLiterals(value: string): string[] {
  return (value.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).map((h) => h.toLowerCase())
}

/** Every hex color the storefront defines in globals.css (palette + body text). */
export function storefrontPalette(): Set<string> {
  const css = fs.readFileSync(STOREFRONT_CSS, "utf8")
  const themeAndBody = css.slice(0, css.indexOf(".cms-article"))
  return new Set(hexLiterals(themeAndBody))
}

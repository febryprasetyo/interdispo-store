import fs from "node:fs"
import path from "node:path"

export const STOREFRONT_ROOT = path.resolve(__dirname, "../..")
export const BACKEND_API_ROOT = path.resolve(STOREFRONT_ROOT, "../backend/src/api")
export const PROXY_API_ROOT = path.join(STOREFRONT_ROOT, "src/app/api")

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const

export interface RouteFile {
  /** URL pattern with `[param]` segments, e.g. `/store/interdispo/guest-orders/[display_id]` */
  pattern: string
  file: string
  methods: string[]
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

export function exportedMethods(source: string): string[] {
  return HTTP_METHODS.filter((m) =>
    new RegExp(`export\\s+(async\\s+)?(function\\s+${m}\\b|const\\s+${m}\\b)`).test(source)
  )
}

/** Collects every `route.ts` under `root`, keyed by its URL pattern relative to `root` + `prefix`. */
export function collectRoutes(root: string, prefix: string): RouteFile[] {
  return walk(root)
    .filter((f) => /[\\/]route\.ts$/.test(f))
    .map((file) => {
      const rel = path.relative(root, path.dirname(file)).split(path.sep).join("/")
      return {
        pattern: `${prefix}/${rel}`.replace(/\/+$/, ""),
        file,
        methods: exportedMethods(fs.readFileSync(file, "utf8")),
      }
    })
}

export function listSourceFiles(root: string): string[] {
  return walk(root).filter((f) => /\.(ts|tsx)$/.test(f))
}

/**
 * Normalizes a literal URL found in source into a comparable path:
 * whole-segment `${expr}` becomes `[*]`, a trailing `${qs}`/`?query` is dropped.
 */
export function normalizeLiteralPath(raw: string): string {
  return raw
    .replace(/\?.*$/, "")
    .replace(/\/\$\{[^}]+\}/g, "/[*]")
    .replace(/\$\{[^}]+\}$/, "")
    .replace(/\/+$/, "")
}

/** True when `concrete` (segments may be `[*]`) matches a route `pattern` (segments may be `[name]`). */
export function matchesPattern(concrete: string, pattern: string): boolean {
  const a = concrete.split("/")
  const b = pattern.split("/")
  if (a.length !== b.length) return false
  return a.every((seg, i) => {
    const isParamA = seg === "[*]"
    const isParamB = /^\[[^\]]+\]$/.test(b[i])
    if (isParamA || isParamB) return isParamA && isParamB
    return seg === b[i]
  })
}

/** Extracts `/prefix/...` URL literals (string or template) from source code. */
export function extractPaths(source: string, prefix: string): string[] {
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")
  const re = new RegExp(`[\`"'](${escaped}[^\`"'\\s]*)`, "g")
  const found = new Set<string>()
  for (const m of source.matchAll(re)) found.add(normalizeLiteralPath(m[1]))
  return [...found]
}

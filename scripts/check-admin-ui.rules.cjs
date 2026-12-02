/**
 * Pure rule logic for scripts/check-admin-ui.mjs (CommonJS so Jest can load it untransformed).
 * Spec: docs/superpowers/specs/2026-12-02-admin-ui-unification-tdd.md §5
 */

const ADMIN_PREFIX = "apps/backend/src/admin"

/** Files whose hex colors are storefront content or print output, not admin chrome. */
const HEX_EXCLUDED_BASENAMES = new Set(["print-labels-html.ts", "code128-svg.ts", "showcase-colors.ts"])

const isStyles = (p) => p.startsWith("styles/")
const isTsx = (p) => p.endsWith(".tsx")
const isScript = (p) => p.endsWith(".ts") || p.endsWith(".tsx")
const basename = (p) => p.slice(p.lastIndexOf("/") + 1)

function countMatches(source, regex) {
  return source.match(regex)?.length ?? 0
}

const STYLE_BLOCK = /style=\{\{[\s\S]*?\}\}/g
const COLOR_PROP = /\b(?:color|background\w*|border\w*)\s*:/

const RULES = [
  {
    id: "hex-color",
    applies: (p) => isScript(p) && !isStyles(p) && !HEX_EXCLUDED_BASENAMES.has(basename(p)),
    count: (s) => countMatches(s, /#[0-9a-fA-F]{3,8}\b/g),
  },
  {
    id: "inline-style-color",
    applies: isTsx,
    count: (s) => (s.match(STYLE_BLOCK) ?? []).filter((block) => COLOR_PROP.test(block)).length,
  },
  {
    id: "tiny-text",
    applies: isTsx,
    count: (s) => countMatches(s, /text-\[(?:9|10|10\.5|11|11\.5|12\.5|13\.5)px\]/g),
  },
  {
    id: "uppercase-label",
    applies: isTsx,
    count: (s) => countMatches(s, /\buppercase\b|\btracking-wider?\b/g),
  },
  {
    id: "gradient",
    applies: () => true,
    count: (s) => countMatches(s, /linear-gradient/g),
  },
  {
    id: "pulse",
    applies: (p) => isTsx(p) && p !== "components/ui/admin-skeleton.tsx",
    count: (s) => countMatches(s, /\banimate-pulse\b/g),
  },
  {
    id: "heavy-radius",
    applies: isTsx,
    count: (s) => countMatches(s, /\brounded-(?:xl|2xl)\b/g),
  },
  {
    id: "important",
    applies: isStyles,
    count: (s) => countMatches(s, /!important/g),
  },
  {
    id: "class-contains-selector",
    applies: isStyles,
    count: (s) => countMatches(s, /\[class\*=/g),
  },
]

const RULE_IDS = RULES.map((r) => r.id)

/** Count violations per rule for one admin-relative file. Zero-hit rules are omitted. */
function scanSource(relPath, source) {
  const result = {}
  for (const rule of RULES) {
    if (!rule.applies(relPath)) continue
    const n = rule.count(source)
    if (n > 0) result[rule.id] = n
  }
  return result
}

/** Ratchet: any (file, rule) whose count exceeds the baseline is a regression; new files baseline at 0. */
function compareWithBaseline(current, baseline) {
  const regressions = []
  for (const file of Object.keys(current).sort()) {
    const before = baseline.files?.[file] ?? {}
    for (const rule of RULE_IDS) {
      const after = current[file][rule] ?? 0
      const prev = before[rule] ?? 0
      if (after > prev) regressions.push({ file, rule, before: prev, after })
    }
  }
  return { regressions }
}

function findViolations(current) {
  const out = []
  for (const file of Object.keys(current).sort()) {
    for (const rule of RULE_IDS) {
      const count = current[file][rule] ?? 0
      if (count > 0) out.push({ file, rule, count })
    }
  }
  return out
}

function normalizeScope(scope) {
  let s = scope.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "")
  if (s.startsWith(`${ADMIN_PREFIX}/`)) s = s.slice(ADMIN_PREFIX.length + 1)
  return s
}

module.exports = { ADMIN_PREFIX, RULE_IDS, scanSource, compareWithBaseline, findViolations, normalizeScope }

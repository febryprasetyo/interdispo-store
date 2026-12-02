#!/usr/bin/env node
/**
 * Admin UI guard — measures visual-debt patterns in apps/backend/src/admin.
 * Spec: docs/superpowers/specs/2026-12-02-admin-ui-unification-tdd.md §5
 *
 *   node scripts/check-admin-ui.mjs                 report, exit 0
 *   node scripts/check-admin-ui.mjs --baseline      write scripts/admin-ui-baseline.json
 *   node scripts/check-admin-ui.mjs --ratchet       fail if any file's count rises vs baseline
 *   node scripts/check-admin-ui.mjs --strict        fail on any violation
 *   node scripts/check-admin-ui.mjs --scope <dir>   limit to a folder (admin- or repo-relative)
 */

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { createRequire } from "node:module"

const __filename = fileURLToPath(import.meta.url)
const ROOT_DIR = path.resolve(path.dirname(__filename), "..")
const require = createRequire(import.meta.url)
const rules = require("./check-admin-ui.rules.cjs")
export const { ADMIN_PREFIX, RULE_IDS, scanSource, compareWithBaseline, findViolations, normalizeScope } = rules

const ADMIN_DIR = path.join(ROOT_DIR, ADMIN_PREFIX)
const BASELINE_PATH = path.join(ROOT_DIR, "scripts/admin-ui-baseline.json")

const TARGET_EXTENSIONS = new Set([".ts", ".tsx", ".css"])
const IGNORED_DIRS = new Set(["node_modules", "dist", ".medusa", "build"])

function collectFiles(dir, out) {
  if (!fs.existsSync(dir)) return
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) collectFiles(path.join(dir, entry.name), out)
    } else if (entry.isFile() && TARGET_EXTENSIONS.has(path.extname(entry.name))) {
      out.push(path.join(dir, entry.name))
    }
  }
}

function scanAdmin(scope) {
  const files = []
  collectFiles(ADMIN_DIR, files)
  const current = {}
  for (const abs of files) {
    const rel = path.relative(ADMIN_DIR, abs).split(path.sep).join("/")
    if (scope && rel !== scope && !rel.startsWith(`${scope}/`)) continue
    current[rel] = scanSource(rel, fs.readFileSync(abs, "utf8"))
  }
  return current
}

function totalsByRule(current) {
  const totals = Object.fromEntries(RULE_IDS.map((id) => [id, 0]))
  for (const counts of Object.values(current)) {
    for (const [rule, n] of Object.entries(counts)) totals[rule] += n
  }
  return totals
}

function groupOf(file) {
  const parts = file.split("/")
  return parts.length > 2 ? parts.slice(0, 2).join("/") : parts[0]
}

function printReport(current, scope) {
  const fileCount = Object.keys(current).length
  console.log(`Admin UI guard — scanned ${fileCount} files under ${ADMIN_PREFIX}${scope ? `/${scope}` : ""}`)
  const totals = totalsByRule(current)
  console.log("\nTotals per rule:")
  for (const id of RULE_IDS) console.log(`  ${String(totals[id]).padStart(5)}  ${id}`)

  const groups = {}
  for (const [file, counts] of Object.entries(current)) {
    const sum = Object.values(counts).reduce((a, b) => a + b, 0)
    if (sum === 0) continue
    const g = groupOf(file)
    groups[g] ??= { total: 0, rules: {} }
    groups[g].total += sum
    for (const [rule, n] of Object.entries(counts)) groups[g].rules[rule] = (groups[g].rules[rule] ?? 0) + n
  }
  const sorted = Object.entries(groups).sort((a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0]))
  if (sorted.length > 0) {
    console.log("\nPer folder:")
    for (const [g, { total, rules }] of sorted) {
      const detail = Object.entries(rules).map(([r, n]) => `${r}=${n}`).join(", ")
      console.log(`  ${String(total).padStart(5)}  ${g}  (${detail})`)
    }
  }
  return totals
}

function readBaseline() {
  if (!fs.existsSync(BASELINE_PATH)) {
    console.error(`FAIL: baseline not found at ${path.relative(ROOT_DIR, BASELINE_PATH)}. Run with --baseline first.`)
    process.exit(1)
  }
  return JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"))
}

function main(argv) {
  const scopeIdx = argv.indexOf("--scope")
  const scope = scopeIdx >= 0 && argv[scopeIdx + 1] ? normalizeScope(argv[scopeIdx + 1]) : ""
  const current = scanAdmin(scope)
  const totals = printReport(current, scope)

  if (argv.includes("--baseline")) {
    if (scope) {
      console.error("FAIL: --baseline cannot be combined with --scope.")
      process.exit(1)
    }
    const files = Object.fromEntries(
      Object.keys(current).sort().filter((f) => Object.keys(current[f]).length > 0).map((f) => [f, current[f]])
    )
    fs.writeFileSync(BASELINE_PATH, `${JSON.stringify({ totals, files }, null, 2)}\n`)
    console.log(`\nBaseline written: ${path.relative(ROOT_DIR, BASELINE_PATH)} (${Object.keys(files).length} files)`)
    return
  }

  if (argv.includes("--strict")) {
    const violations = findViolations(current)
    if (violations.length > 0) {
      console.error(`\nFAIL (strict): ${violations.length} violation(s):`)
      for (const v of violations) console.error(`  ${v.file}  ${v.rule}=${v.count}`)
      process.exit(1)
    }
    console.log("\nOK (strict): 0 violations.")
    return
  }

  if (argv.includes("--ratchet")) {
    const { regressions } = compareWithBaseline(current, readBaseline())
    if (regressions.length > 0) {
      console.error(`\nFAIL (ratchet): ${regressions.length} regression(s) vs baseline:`)
      for (const r of regressions) console.error(`  ${r.file}  ${r.rule}: ${r.before} -> ${r.after}`)
      process.exit(1)
    }
    console.log("\nOK (ratchet): no file exceeds its baseline.")
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main(process.argv.slice(2))
}

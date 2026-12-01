#!/usr/bin/env node

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, "..")

const MAX_LINES = 500
const WATCHLIST_THRESHOLD = 450

const SCAN_ROOTS = [
  "apps/backend/src",
  "apps/storefront/src",
  "packages",
]

const TARGET_EXTENSIONS = new Set([".ts", ".tsx", ".css"])
const IGNORED_DIRS = new Set([
  "node_modules",
  "dist",
  ".next",
  ".medusa",
  "build",
  ".turbo",
  ".git",
])

/**
 * Explicit allowlist for cohesive files allowed to exceed MAX_LINES.
 * Format: { "repo/relative/path.ts": "Reason documented in docs/2026-11-30-modular-refactor-todo.md" }
 */
const ALLOWLIST = {}

function toPosixPath(filePath) {
  return filePath.split(path.sep).join("/")
}

function countLines(content) {
  if (content.length === 0) return 0
  const normalized = content.replace(/\r\n/g, "\n")
  const trimmed = normalized.endsWith("\n") ? normalized.slice(0, -1) : normalized
  if (trimmed.length === 0) return 0
  return trimmed.split("\n").length
}

function collectFiles(dirPath, results) {
  if (!fs.existsSync(dirPath)) return
  const entries = fs.readdirSync(dirPath, { withFileTypes: true })
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue
      collectFiles(path.join(dirPath, entry.name), results)
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name)
      if (TARGET_EXTENSIONS.has(ext)) {
        results.push(path.join(dirPath, entry.name))
      }
    }
  }
}

function main() {
  const files = []
  for (const root of SCAN_ROOTS) {
    collectFiles(path.join(ROOT_DIR, root), files)
  }

  const offenders = []
  const allowlisted = []
  const watchlist = []

  for (const absPath of files) {
    const relPath = toPosixPath(path.relative(ROOT_DIR, absPath))
    const content = fs.readFileSync(absPath, "utf8")
    const lines = countLines(content)

    if (lines > MAX_LINES) {
      if (Object.hasOwn(ALLOWLIST, relPath)) {
        allowlisted.push({ path: relPath, lines, reason: ALLOWLIST[relPath] })
      } else {
        offenders.push({ path: relPath, lines })
      }
    } else if (lines >= WATCHLIST_THRESHOLD) {
      watchlist.push({ path: relPath, lines })
    }
  }

  offenders.sort((a, b) => b.lines - a.lines || a.path.localeCompare(b.path))
  allowlisted.sort((a, b) => b.lines - a.lines || a.path.localeCompare(b.path))
  watchlist.sort((a, b) => b.lines - a.lines || a.path.localeCompare(b.path))

  console.log(
    `Scanned ${files.length} files (*.ts, *.tsx, *.css) under ${SCAN_ROOTS.join(", ")} (limit: ${MAX_LINES} lines)`
  )

  if (allowlisted.length > 0) {
    console.log(`\nAllowlisted files (> ${MAX_LINES} lines): ${allowlisted.length}`)
    for (const item of allowlisted) {
      console.log(`  ${String(item.lines).padStart(5)} lines  ${item.path} — ${item.reason}`)
    }
  }

  if (watchlist.length > 0) {
    console.log(
      `\nWatchlist (${WATCHLIST_THRESHOLD}-${MAX_LINES} lines): ${watchlist.length}`
    )
    for (const item of watchlist) {
      console.log(`  ${String(item.lines).padStart(5)} lines  ${item.path}`)
    }
  }

  if (offenders.length > 0) {
    console.error(
      `\nFAIL: ${offenders.length} non-allowlisted file(s) exceed ${MAX_LINES} lines:`
    )
    for (const item of offenders) {
      const excess = item.lines - MAX_LINES
      console.error(
        `  ${String(item.lines).padStart(5)} lines (+${excess})  ${item.path}`
      )
    }
    process.exit(1)
  }

  console.log(`\nOK: 0 non-allowlisted files exceed ${MAX_LINES} lines.`)
}

main()

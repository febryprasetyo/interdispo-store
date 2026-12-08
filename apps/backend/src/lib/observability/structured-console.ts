import { format } from "util"
import { getRequestContext } from "./request-context"

type Level = "debug" | "info" | "warn" | "error"

const METHODS: Array<[keyof Console & ("log" | "info" | "warn" | "error" | "debug"), Level]> = [
  ["debug", "debug"],
  ["log", "info"],
  ["info", "info"],
  ["warn", "warn"],
  ["error", "error"],
]

let installed = false

/** JSON when LOG_FORMAT=json, or by default in production; plain text otherwise. */
export function structuredLoggingEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const flag = (env.LOG_FORMAT ?? "").trim().toLowerCase()
  if (flag === "json") return true
  if (flag === "text" || flag === "pretty") return false
  return env.NODE_ENV === "production"
}

/** One log line: timestamp, level, environment, process role, correlation id, message. */
export function buildLogLine(level: Level, args: unknown[], now: Date = new Date()): string {
  const ctx = getRequestContext()
  const entry: Record<string, unknown> = {
    ts: now.toISOString(),
    level,
    env: process.env.APP_ENVIRONMENT || "sandbox",
    role: process.env.MEDUSA_WORKER_MODE || "shared",
  }
  if (ctx?.requestId) entry.request_id = ctx.requestId
  if (ctx?.job) entry.job = ctx.job
  const firstError = args.find((a): a is Error => a instanceof Error)
  entry.msg = format(...args.map((a) => (a instanceof Error ? a.message : a)))
  if (firstError?.stack) entry.stack = firstError.stack
  return JSON.stringify(entry)
}

/**
 * Routes console.* through a JSON line writer so the existing log calls become
 * structured and carry the request id, without touching every call site.
 * Idempotent; a no-op when structured logging is off.
 */
export function installStructuredConsole(): boolean {
  if (installed || !structuredLoggingEnabled()) return installed
  for (const [method, level] of METHODS) {
    const stream = level === "warn" || level === "error" ? process.stderr : process.stdout
    console[method] = (...args: unknown[]) => {
      stream.write(buildLogLine(level, args) + "\n")
    }
  }
  installed = true
  return true
}

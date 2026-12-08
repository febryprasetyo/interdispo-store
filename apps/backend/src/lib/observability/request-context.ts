import { AsyncLocalStorage } from "async_hooks"
import crypto from "crypto"

/**
 * Correlation context carried through one HTTP request or one background job,
 * so every log line it produces can be tied together (Caddy → backend → worker).
 */
export interface RequestContext {
  requestId: string
  /** Scheduled job or queue name when running outside an HTTP request. */
  job?: string
}

const storage = new AsyncLocalStorage<RequestContext>()

/** Header used end to end. Caddy sets it, the backend echoes it, jobs carry it in their data. */
export const REQUEST_ID_HEADER = "x-request-id"

const VALID_ID = /^[A-Za-z0-9._:-]{8,80}$/

export function newRequestId(): string {
  return crypto.randomUUID()
}

/** Accepts an upstream id only when it looks like one; anything else gets a fresh id. */
export function normalizeRequestId(raw: unknown): string {
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === "string" && VALID_ID.test(value) ? value : newRequestId()
}

export function runWithContext<T>(context: RequestContext, fn: () => T): T {
  return storage.run(context, fn)
}

export function getRequestContext(): RequestContext | undefined {
  return storage.getStore()
}

export function getRequestId(): string | undefined {
  return storage.getStore()?.requestId
}

/** Runs a scheduled job / queue job with its own correlation id. */
export function runAsJob<T>(job: string, fn: () => T, requestId?: string): T {
  return storage.run({ requestId: requestId && VALID_ID.test(requestId) ? requestId : `job-${newRequestId()}`, job }, fn)
}

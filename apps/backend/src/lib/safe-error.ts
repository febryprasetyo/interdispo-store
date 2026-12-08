/**
 * Error shape that is safe to write to logs (UU PDP): keeps what is needed to debug, drops the fields where
 * drivers and HTTP clients echo data back. Postgres puts whole rows in `detail` ("Failing row contains
 * (..., email, phone, address ...)", "Key (email)=(...) already exists"), plus `where` / `parameters`;
 * HTTP clients attach request/response bodies (customer_details, addresses).
 */
export interface SafeErrorLog {
  name?: string
  message: string
  code?: string
  constraint?: string
  table?: string
  status?: number
  stack?: string
}

const MAX_MESSAGE = 500

export function safeError(err: unknown): SafeErrorLog {
  if (!(err instanceof Error) && (typeof err !== "object" || err === null)) {
    return { message: typeof err === "string" ? err.slice(0, MAX_MESSAGE) : String(err) }
  }
  const e = err as Partial<Error> & Record<string, unknown>
  const out: SafeErrorLog = { message: String(e.message ?? "").slice(0, MAX_MESSAGE) }
  if (typeof e.name === "string") out.name = e.name
  if (typeof e.code === "string" || typeof e.code === "number") out.code = String(e.code)
  if (typeof e.constraint === "string") out.constraint = e.constraint
  if (typeof e.table === "string") out.table = e.table
  const status = e.status ?? e.statusCode
  if (typeof status === "number") out.status = status
  if (typeof e.stack === "string") out.stack = e.stack.split("\n").slice(1, 6).join("\n")
  return out
}

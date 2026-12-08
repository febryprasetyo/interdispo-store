import { Pool } from "pg"

const DEFAULT_DB_URL =
  "postgres://interdispo@127.0.0.1:5436/interdispo_sandbox"

let sharedPool: Pool | null = null

/**
 * Returns a singleton PostgreSQL connection pool for custom Interdispo modules and routes.
 */
export function getPgPool(): Pool {
  if (!sharedPool) {
    const connectionString =
      process.env.DIRECT_DATABASE_URL ||
      process.env.DATABASE_URL ||
      DEFAULT_DB_URL
    sharedPool = new Pool({
      connectionString,
      max: Number(process.env.PG_POOL_MAX) || 10,
      // Fail fast instead of waiting forever when the pool is exhausted
      // (a stuck request should surface as an error, not hang the process).
      connectionTimeoutMillis: Number(process.env.PG_POOL_CONNECTION_TIMEOUT_MS) || 10_000,
    })
  }
  return sharedPool
}

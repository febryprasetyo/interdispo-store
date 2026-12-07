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
      max: 10,
    })
  }
  return sharedPool
}

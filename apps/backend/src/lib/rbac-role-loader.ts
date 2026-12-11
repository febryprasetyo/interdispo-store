import { getPgPool } from "./db"
import { applyStoredRoles, type StoredRoleRow } from "./rbac"

const ROLE_REGISTRY_TTL_MS = 15_000

let loadedAt = 0
let inFlight: Promise<void> | null = null
let warned = false

/**
 * Refreshes the in-memory role registry (custom roles + edited system presets) from PostgreSQL.
 * Cached for 15 s per process; `force` reloads immediately (after a role change on this instance).
 * On DB errors (e.g. migration 017 not applied yet) the last known registry / system defaults stay active.
 */
export async function ensureRoleRegistry(force = false): Promise<void> {
  if (!force && Date.now() - loadedAt < ROLE_REGISTRY_TTL_MS) return
  if (inFlight) return inFlight
  inFlight = (async () => {
    try {
      const { rows } = await getPgPool().query<StoredRoleRow>(
        `SELECT key, name, description, permissions, updated_at FROM interdispo_rbac_roles`
      )
      applyStoredRoles(rows)
      loadedAt = Date.now()
    } catch (err) {
      if (!warned) {
        warned = true
        console.warn("[rbac-roles] Gagal memuat role dari database:", err instanceof Error ? err.message : err)
      }
      loadedAt = Date.now()
    } finally {
      inFlight = null
    }
  })()
  return inFlight
}

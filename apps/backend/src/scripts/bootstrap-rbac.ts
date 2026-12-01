import * as dotenv from "dotenv"
import type { UserAccessMetadata } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../lib/db"
import { isValidRole } from "../lib/rbac"

dotenv.config()

interface RawAdminUserRow {
  id: string
  email: string
  metadata: Record<string, unknown> | null
  created_at: Date
}

function parseBootstrapAllowlist(): Set<string> {
  const raw = process.env.RBAC_BOOTSTRAP_SUPER_ADMINS || ""
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  )
}

/**
 * Ensures every admin user in PostgreSQL has valid `metadata.interdispo_access`
 * and guarantees at least one `super_admin` exists to prevent lockouts.
 */
export async function bootstrapRbacAccess(): Promise<void> {
  const db = getPgPool()
  const allowlist = parseBootstrapAllowlist()

  const { rows } = await db.query<RawAdminUserRow>(
    `
    SELECT id, email, metadata, created_at
    FROM "user"
    WHERE deleted_at IS NULL
    ORDER BY created_at ASC
    `
  )

  if (rows.length === 0) {
    console.log("No admin users found in database; skipping RBAC bootstrap.")
    return
  }

  let hasSuperAdmin = rows.some((row) => {
    const meta = row.metadata?.interdispo_access as
      | Partial<UserAccessMetadata>
      | undefined
    return meta?.role === "super_admin"
  })

  for (let i = 0; i < rows.length; i += 1) {
    const user = rows[i]
    const currentMeta = user.metadata ?? {}
    const existingAccess = currentMeta.interdispo_access as
      | Partial<UserAccessMetadata>
      | undefined

    if (existingAccess && isValidRole(existingAccess.role)) {
      continue
    }

    const inAllowlist = allowlist.has(user.email.trim().toLowerCase())
    const shouldPromoteEarliest = !hasSuperAdmin && i === 0
    const assignedRole =
      inAllowlist || shouldPromoteEarliest ? "super_admin" : "admin_cs"

    if (assignedRole === "super_admin") {
      hasSuperAdmin = true
    }

    const nextAccess: UserAccessMetadata = {
      version: 1,
      role: assignedRole,
      overrides: {},
      updated_at: new Date().toISOString(),
      updated_by: "bootstrap-rbac",
    }

    const nextMetadata = {
      ...currentMeta,
      interdispo_access: nextAccess,
    }

    await db.query(
      `
      UPDATE "user"
      SET metadata = $1::jsonb, updated_at = NOW()
      WHERE id = $2
      `,
      [JSON.stringify(nextMetadata), user.id]
    )

    console.log(
      `[bootstrap-rbac] Assigned role="${assignedRole}" to ${user.email} (${user.id})`
    )
  }
}

if (require.main === module) {
  bootstrapRbacAccess()
    .then(async () => {
      await getPgPool().end()
      process.exit(0)
    })
    .catch(async (error) => {
      console.error("[bootstrap-rbac] Failed:", error)
      await getPgPool().end()
      process.exit(1)
    })
}

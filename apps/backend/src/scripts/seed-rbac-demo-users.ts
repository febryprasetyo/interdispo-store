import { execFileSync } from "child_process"
import * as path from "path"
import * as dotenv from "dotenv"
import type {
  InterdispoRole,
  PermissionKey,
  UserAccessMetadata,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../lib/db"
import { normalizeOverrides } from "../lib/rbac"

dotenv.config()

interface DemoAdminAccountSpec {
  email: string
  first_name: string
  last_name: string
  role: InterdispoRole
  overrides: Partial<Record<PermissionKey, boolean>>
}

interface RawUserRow {
  id: string
  email: string
  metadata: Record<string, unknown> | null
}

// Tidak ada password bawaan: repo publik, jadi password demo wajib datang dari env.
const DEFAULT_DEMO_PASSWORD = (process.env.RBAC_DEMO_PASSWORD ?? "").trim()

const DEMO_ACCOUNTS: DemoAdminAccountSpec[] = [
  {
    email: "admin@interdispo.id",
    first_name: "Budi",
    last_name: "Santoso",
    role: "super_admin",
    overrides: {},
  },
  {
    email: "cs@interdispo.id",
    first_name: "Siti",
    last_name: "Rahmawati",
    role: "admin_cs",
    overrides: {},
  },
  {
    email: "gudang@interdispo.id",
    first_name: "Agus",
    last_name: "Pratama",
    role: "warehouse_staff",
    overrides: {},
  },
  {
    email: "rina.ops@interdispo.id",
    first_name: "Rina",
    last_name: "Operasional",
    role: "admin_cs",
    overrides: {
      "module.shipping": true,
      "module.inventory": true,
      "action.dispatch_pickup": true,
    },
  },
]

function createMedusaUserWithCli(email: string, password: string): void {
  const backendRoot = path.resolve(__dirname, "../..")
  try {
    execFileSync(
      "npx",
      ["medusa", "user", "-e", email, "-p", password],
      { cwd: backendRoot, stdio: "inherit" }
    )
    return
  } catch (localErr) {
    console.warn(
      `[seed-rbac-demo-users] Local medusa CLI failed for ${email}, retrying via interdispo-backend container...`,
      localErr instanceof Error ? localErr.message : localErr
    )
  }

  execFileSync(
    "docker",
    [
      "exec",
      "interdispo-backend",
      "npx",
      "medusa",
      "user",
      "-e",
      email,
      "-p",
      password,
    ],
    { stdio: "inherit" }
  )
}

async function findActiveUserByEmail(email: string): Promise<RawUserRow | null> {
  const db = getPgPool()
  const { rows } = await db.query<RawUserRow>(
    `
    SELECT id, email, metadata
    FROM "user"
    WHERE LOWER(email) = LOWER($1)
      AND deleted_at IS NULL
    LIMIT 1
    `,
    [email]
  )
  return rows[0] ?? null
}

/**
 * Idempotently ensures the 4 RBAC demo admin accounts exist in Medusa v2
 * with their assigned names, roles, and permission overrides.
 */
export async function seedRbacDemoUsers(): Promise<void> {
  if ((process.env.APP_ENVIRONMENT ?? "").trim().toLowerCase() === "production") {
    throw new Error("[seed-rbac-demo-users] Akun demo tidak boleh dibuat di production.")
  }
  if (DEFAULT_DEMO_PASSWORD.length < 12) {
    throw new Error("[seed-rbac-demo-users] Set RBAC_DEMO_PASSWORD (minimal 12 karakter) sebelum menjalankan seed.")
  }
  const db = getPgPool()

  for (const account of DEMO_ACCOUNTS) {
    let user = await findActiveUserByEmail(account.email)

    if (!user) {
      console.log(
        `[seed-rbac-demo-users] Creating Medusa user ${account.email}...`
      )
      createMedusaUserWithCli(account.email, DEFAULT_DEMO_PASSWORD)
      user = await findActiveUserByEmail(account.email)
      if (!user) {
        throw new Error(
          `Created user ${account.email} via Medusa CLI, but row was not found in "user" table.`
        )
      }
    }

    const currentMeta = user.metadata ?? {}
    const nextAccess: UserAccessMetadata = {
      version: 1,
      role: account.role,
      overrides: normalizeOverrides(account.role, account.overrides),
      updated_at: new Date().toISOString(),
      updated_by: "seed-rbac-demo-users",
    }

    const nextMetadata = {
      ...currentMeta,
      interdispo_access: nextAccess,
    }

    await db.query(
      `
      UPDATE "user"
      SET first_name = $1,
          last_name = $2,
          metadata = $3::jsonb,
          updated_at = NOW()
      WHERE id = $4
      `,
      [
        account.first_name,
        account.last_name,
        JSON.stringify(nextMetadata),
        user.id,
      ]
    )

    console.log(
      `[seed-rbac-demo-users] Synced ${account.email} (${account.first_name} ${account.last_name}) -> role=${account.role}, overrides=${JSON.stringify(nextAccess.overrides)}`
    )
  }
}

if (require.main === module) {
  seedRbacDemoUsers()
    .then(async () => {
      await getPgPool().end()
      process.exit(0)
    })
    .catch(async (error) => {
      console.error("[seed-rbac-demo-users] Failed:", error)
      await getPgPool().end()
      process.exit(1)
    })
}

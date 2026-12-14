import { getAppEnvironment } from "./index"

export interface DemoLoginPreset {
  label: string
  email: string
  password: string
  badgeColor: string
  subtitle: string
}

/** Akun demo untuk login cepat — hanya untuk sandbox lokal (data uji). Password dari RBAC_DEMO_PASSWORD. */
const SANDBOX_DEMO_LOGIN_ACCOUNTS: Omit<DemoLoginPreset, "password">[] = [
  {
    label: "Super Admin",
    email: "admin@interdispo.id",
    badgeColor: "#01244D",
    subtitle: "Akses Penuh (17/17 izin)",
  },
  {
    label: "Admin CS & Order",
    email: "cs@interdispo.id",
    badgeColor: "#014EA2",
    subtitle: "Dashboard, Pesanan, Retur, Pelanggan",
  },
  {
    label: "Staf Gudang",
    email: "gudang@interdispo.id",
    badgeColor: "#048987",
    subtitle: "Pengiriman, Inventaris & Opname",
  },
  {
    label: "Admin CS + Gudang",
    email: "rina.ops@interdispo.id",
    badgeColor: "#0F766E",
    subtitle: "Contoh akses gabungan (CS + Gudang)",
  },
]

/**
 * Production tidak pernah membagikan kredensial (daftar kosong). Di sandbox pun daftar hanya
 * muncul bila ENABLE_DEMO_LOGINS=true (khusus stack lokal), karena endpoint ini publik.
 */
export function getDemoLoginPresets(env: NodeJS.ProcessEnv = process.env): DemoLoginPreset[] {
  if (getAppEnvironment(env) !== "sandbox") return []
  if ((env.ENABLE_DEMO_LOGINS ?? "").trim().toLowerCase() !== "true") return []
  const password = (env.RBAC_DEMO_PASSWORD ?? "").trim()
  if (!password) return []
  return SANDBOX_DEMO_LOGIN_ACCOUNTS.map((account) => ({ ...account, password }))
}

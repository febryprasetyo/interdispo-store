import { getAppEnvironment } from "./index"

export interface DemoLoginPreset {
  label: string
  email: string
  password: string
  badgeColor: string
  subtitle: string
}

/** Akun demo untuk login cepat — hanya untuk lingkungan sandbox (data uji). */
const SANDBOX_DEMO_LOGIN_PRESETS: DemoLoginPreset[] = [
  {
    label: "Super Admin",
    email: "admin@interdispo.id",
    password: "Interdispo2026!",
    badgeColor: "#01244D",
    subtitle: "Akses Penuh (17/17 izin)",
  },
  {
    label: "Admin CS & Order",
    email: "cs@interdispo.id",
    password: "Interdispo2026!",
    badgeColor: "#014EA2",
    subtitle: "Dashboard, Pesanan, Retur, Pelanggan",
  },
  {
    label: "Staf Gudang",
    email: "gudang@interdispo.id",
    password: "Interdispo2026!",
    badgeColor: "#048987",
    subtitle: "Pengiriman, Inventaris & Opname",
  },
  {
    label: "Admin CS + Gudang",
    email: "rina.ops@interdispo.id",
    password: "Interdispo2026!",
    badgeColor: "#0F766E",
    subtitle: "Contoh akses gabungan (CS + Gudang)",
  },
]

/** Production tidak pernah membagikan kredensial (daftar kosong). */
export function getDemoLoginPresets(env: NodeJS.ProcessEnv = process.env): DemoLoginPreset[] {
  return getAppEnvironment(env) === "sandbox" ? SANDBOX_DEMO_LOGIN_PRESETS : []
}

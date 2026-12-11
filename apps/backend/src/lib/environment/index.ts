/**
 * Lingkungan aplikasi (pola Midtrans): Production dan Sandbox adalah dua stack terpisah
 * (database, Redis, bucket Garage, key integrator sendiri). Nilai dibaca dari env saat start.
 */
export type AppEnvironment = "production" | "sandbox"

export interface AppEnvironmentInfo {
  environment: AppEnvironment
  /** Origin Admin/API tiap lingkungan untuk dropdown Environment di Admin. */
  switchUrls: Record<AppEnvironment, string>
  /** true bila Midtrans memakai key live production. */
  paymentLive: boolean
  /** true bila Biteship memakai mode live. */
  shippingLive: boolean
}

/** Default "sandbox" agar stack tanpa konfigurasi tidak pernah dianggap production. */
export function getAppEnvironment(env: NodeJS.ProcessEnv = process.env): AppEnvironment {
  return (env.APP_ENVIRONMENT ?? "").trim().toLowerCase() === "production" ? "production" : "sandbox"
}

const trimOrigin = (value: string | undefined): string => (value ?? "").trim().replace(/\/+$/, "")

export function getAppEnvironmentInfo(env: NodeJS.ProcessEnv = process.env): AppEnvironmentInfo {
  const mode = (env.MIDTRANS_PROVIDER_MODE ?? "").trim().toLowerCase()
  return {
    environment: getAppEnvironment(env),
    switchUrls: {
      production: trimOrigin(env.ENV_SWITCH_PRODUCTION_URL),
      // Sandbox hanya berjalan lokal: production tidak pernah menautkan ke sandbox.
      sandbox: getAppEnvironment(env) === "production" ? "" : trimOrigin(env.ENV_SWITCH_SANDBOX_URL),
    },
    paymentLive: mode === "live" && env.MIDTRANS_IS_PRODUCTION === "true",
    shippingLive: (env.BITESHIP_PROVIDER_MODE ?? "").trim().toLowerCase() === "live",
  }
}

/**
 * Daftar kesalahan konfigurasi yang membuat data/transaksi bisa tercampur antar lingkungan.
 * Dipanggil di medusa-config.ts; backend menolak start bila ada kesalahan.
 */
export function findEnvironmentConfigErrors(env: NodeJS.ProcessEnv = process.env): string[] {
  const errors: string[] = []
  const environment = getAppEnvironment(env)
  const serverKey = (env.MIDTRANS_SERVER_KEY ?? "").trim()
  const isSandboxKey = serverKey.startsWith("SB-")
  const midtransLive = (env.MIDTRANS_PROVIDER_MODE ?? "").trim().toLowerCase() === "live"

  if (environment === "sandbox") {
    if (env.MIDTRANS_IS_PRODUCTION === "true") {
      errors.push("Lingkungan sandbox tidak boleh memakai MIDTRANS_IS_PRODUCTION=true.")
    }
    if (midtransLive && serverKey && !isSandboxKey) {
      errors.push("Lingkungan sandbox wajib memakai MIDTRANS_SERVER_KEY sandbox (awalan SB-).")
    }
  } else if (midtransLive) {
    if (!serverKey || serverKey.startsWith("CHANGE_ME")) {
      // Tanpa ini provider diam-diam jatuh ke mode mock (webhook tanpa signature) di production.
      errors.push("Lingkungan production dengan Midtrans live wajib MIDTRANS_SERVER_KEY yang valid.")
    }
    if (isSandboxKey) {
      errors.push("Lingkungan production tidak boleh memakai MIDTRANS_SERVER_KEY sandbox (awalan SB-).")
    }
    if (env.MIDTRANS_IS_PRODUCTION !== "true") {
      errors.push("Lingkungan production dengan Midtrans live wajib MIDTRANS_IS_PRODUCTION=true.")
    }
  }
  return errors
}

const WEAK_SECRET_PATTERNS = ["supersecret", "dev-only", "changeme"]

/**
 * Rejects missing, short (<16 chars), or dev-default signing secrets when NODE_ENV=production.
 */
export function findProductionSecretErrors(env: NodeJS.ProcessEnv = process.env): string[] {
  if (env.NODE_ENV !== "production" || env.MEDUSA_SKIP_SECRET_CHECK === "1") {
    return []
  }
  const errors: string[] = []
  const required = ["JWT_SECRET", "COOKIE_SECRET", "GUEST_TOKEN_HMAC_SECRET"] as const
  for (const key of required) {
    const val = (env[key] ?? "").trim()
    const lower = val.toLowerCase()
    if (!val || val.length < 16 || WEAK_SECRET_PATTERNS.some((p) => lower.includes(p))) {
      errors.push(`${key} wajib diisi secret produksi yang kuat (minimal 16 karakter, bukan nilai default dev).`)
    }
  }
  return errors
}

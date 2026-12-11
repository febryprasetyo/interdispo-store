import crypto from "crypto"
import type {
  AdminAccountState,
  AdminAccountStatus,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export const ACCOUNT_METADATA_KEY = "interdispo_account"
export const ACTIVATION_TOKEN_TTL_HOURS = 72
export const RESET_TOKEN_TTL_HOURS = 24
export const MAX_TOKEN_FAILED_ATTEMPTS = 5
export const MIN_STAFF_PASSWORD_LENGTH = 10

const VALID_STATUSES: AdminAccountStatus[] = [
  "pending_activation",
  "active",
  "disabled",
]

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null
}

/**
 * Reads the staff account lifecycle state from user metadata.
 * Accounts without lifecycle metadata (created before this feature) are treated as active.
 */
export function readAdminAccountState(
  metadata: Record<string, unknown> | null | undefined
): AdminAccountState {
  const raw = metadata?.[ACCOUNT_METADATA_KEY]
  if (!raw || typeof raw !== "object") {
    return { status: "active" }
  }
  const record = raw as Record<string, unknown>
  const status = VALID_STATUSES.includes(record.status as AdminAccountStatus)
    ? (record.status as AdminAccountStatus)
    : "active"
  const before = record.status_before_disable
  return {
    status,
    created_at: asString(record.created_at),
    created_by: asString(record.created_by),
    activated_at: asString(record.activated_at),
    password_changed_at: asString(record.password_changed_at),
    disabled_at: asString(record.disabled_at),
    disabled_by: asString(record.disabled_by),
    disabled_reason: asString(record.disabled_reason),
    status_before_disable:
      before === "active" || before === "pending_activation" ? before : null,
  }
}

export function isAccountActive(
  metadata: Record<string, unknown> | null | undefined
): boolean {
  return readAdminAccountState(metadata).status === "active"
}

/** Returns a copy of the metadata with the account lifecycle state replaced. */
export function withAccountState(
  metadata: Record<string, unknown> | null | undefined,
  state: AdminAccountState
): Record<string, unknown> {
  return { ...(metadata ?? {}), [ACCOUNT_METADATA_KEY]: state }
}

/** Staff password policy: min 10 characters, at least one letter and one digit, not the email. */
export function getStaffPasswordPolicyError(
  password: unknown,
  email?: string
): string | null {
  if (typeof password !== "string" || password.length < MIN_STAFF_PASSWORD_LENGTH) {
    return `Kata sandi minimal ${MIN_STAFF_PASSWORD_LENGTH} karakter.`
  }
  if (password.length > 128) {
    return "Kata sandi maksimal 128 karakter."
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Kata sandi wajib mengandung kombinasi huruf dan angka."
  }
  if (email && password.trim().toLowerCase() === email.trim().toLowerCase()) {
    return "Kata sandi tidak boleh sama dengan alamat email."
  }
  return null
}

const TEMP_PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"
const TEMP_PASSWORD_DIGITS = "23456789"

/** Generates a readable 14-character temporary password, e.g. "Xk7m-Rp4q-Tz9w". */
export function generateTemporaryPassword(): string {
  const groups: string[] = []
  for (let g = 0; g < 3; g += 1) {
    let group = ""
    for (let i = 0; i < 4; i += 1) {
      group += TEMP_PASSWORD_ALPHABET[crypto.randomInt(TEMP_PASSWORD_ALPHABET.length)]
    }
    groups.push(group)
  }
  // Guarantee at least one digit so the temporary password itself satisfies the policy
  const digit = TEMP_PASSWORD_DIGITS[crypto.randomInt(TEMP_PASSWORD_DIGITS.length)]
  const pos = crypto.randomInt(4)
  groups[1] = groups[1].slice(0, pos) + digit + groups[1].slice(pos + 1)
  return groups.join("-")
}

export function hashAccountToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex")
}

export function generateAccountToken(): string {
  return crypto.randomBytes(32).toString("base64url")
}

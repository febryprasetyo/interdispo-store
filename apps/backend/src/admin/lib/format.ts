import type { CSSProperties } from "react"

/**
 * Format a numeric value into Indonesian Rupiah (`Rp 120.000`).
 */
export function formatRupiah(
  amount: number,
  options: { withPrefix?: boolean } = {}
): string {
  const { withPrefix = true } = options
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(safe)
  return withPrefix ? `Rp ${formatted}` : formatted
}

function parseDateInput(dateInput: string | Date | null | undefined): Date | null {
  if (!dateInput) return null
  if (dateInput instanceof Date) {
    return Number.isNaN(dateInput.getTime()) ? null : dateInput
  }

  const trimmed = dateInput.trim()
  if (!trimmed) return null

  // Parse YYYY-MM-DD in local time so calendar dates do not shift across timezones.
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1])
    const month = Number(dateOnlyMatch[2])
    const day = Number(dateOnlyMatch[3])
    if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null
    return new Date(year, month - 1, day)
  }

  const parsed = new Date(trimmed)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/**
 * Format a date string or `Date` into Indonesian short date (`01 Des 2026`).
 */
export function formatDateId(
  dateInput: string | Date | null | undefined,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!dateInput) return "—"
  const parsed = parseDateInput(dateInput)
  if (!parsed) {
    return typeof dateInput === "string" ? dateInput : "—"
  }
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  }).format(parsed)
}

/**
 * Format a timestamp into Indonesian date and time (`01 Des 2026, 14.30`).
 */
export function formatDateTimeId(
  dateInput: string | Date | null | undefined
): string {
  if (!dateInput) return "—"
  const parsed = parseDateInput(dateInput)
  if (!parsed) {
    return typeof dateInput === "string" ? dateInput : "—"
  }
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed)
}

/**
 * Check whether an ISO date (`YYYY-MM-DD`) is strictly earlier than today.
 */
export function isDateExpired(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false
  const today = new Date()
  const isoToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`
  return dateStr.trim().slice(0, 10) < isoToday
}

export type StatusTone = "success" | "info" | "warning" | "danger" | "neutral"

/**
 * Return Light & Dark Clinical Mode inline badge styles for common operational states.
 */
export function getStatusToneStyle(tone: StatusTone): CSSProperties {
  switch (tone) {
    case "success":
      return {
        backgroundColor: "var(--id-badge-teal-bg)",
        border: "1px solid var(--id-badge-teal-border)",
        color: "var(--id-teal)",
      }
    case "info":
      return {
        backgroundColor: "var(--id-tint)",
        border: "1px solid var(--id-badge-blue-border)",
        color: "var(--id-primary)",
      }
    case "warning":
      return {
        backgroundColor: "rgba(217, 119, 6, 0.14)",
        border: "1px solid rgba(217, 119, 6, 0.35)",
        color: "#d97706",
      }
    case "danger":
      return {
        backgroundColor: "rgba(239, 68, 68, 0.12)",
        border: "1px solid rgba(239, 68, 68, 0.35)",
        color: "#ef4444",
      }
    case "neutral":
    default:
      return {
        backgroundColor: "var(--id-surface-subtle)",
        border: "1px solid var(--id-border)",
        color: "var(--id-text-muted)",
      }
  }
}

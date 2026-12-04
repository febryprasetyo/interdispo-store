import { Badge } from "@medusajs/ui"
import type { AdminStatusTone } from "../../lib/status-tone"

export type { AdminStatusTone }

export interface AdminStatusBadgeProps {
  tone: AdminStatusTone
  label: string
  className?: string
}

const TONE_COLOR: Record<AdminStatusTone, "green" | "orange" | "red" | "blue" | "grey"> = {
  success: "green",
  warning: "orange",
  danger: "red",
  info: "blue",
  neutral: "grey",
}

/**
 * Status pill rendered with Medusa's own `Badge`, so custom pages and native pages
 * show identical badges (TDD §3.5). Pick the tone with `lib/status-tone.ts`.
 */
export function AdminStatusBadge({ tone, label, className }: AdminStatusBadgeProps) {
  return (
    <Badge color={TONE_COLOR[tone]} size="2xsmall" className={className}>
      {label}
    </Badge>
  )
}

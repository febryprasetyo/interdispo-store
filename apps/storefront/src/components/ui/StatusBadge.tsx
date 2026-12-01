import type { ReactNode } from "react"

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger"

export interface StatusBadgeProps {
  tone?: StatusTone
  size?: "sm" | "md"
  icon?: ReactNode
  dot?: boolean
  className?: string
  children: ReactNode
}

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  info: "bg-[#EEF5FC] text-[#014EA2] border-[#BFDBFE]",
  success: "bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]",
  warning: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#DD0E1A] border-[#FECACA]",
}

const DOT_CLASSES: Record<StatusTone, string> = {
  neutral: "bg-slate-500",
  info: "bg-[#014EA2]",
  success: "bg-[#15803D]",
  warning: "bg-[#B45309]",
  danger: "bg-[#DD0E1A]",
}

const SIZE_CLASSES: Record<NonNullable<StatusBadgeProps["size"]>, string> = {
  sm: "px-2.5 py-0.5 text-[11px]",
  md: "px-3.5 py-1.5 text-xs",
}

/**
 * Consistent status pill for orders, stock availability, tracking, and articles.
 */
export function StatusBadge({
  tone = "neutral",
  size = "md",
  icon,
  dot = false,
  className = "",
  children,
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold border leading-tight ${TONE_CLASSES[tone]} ${SIZE_CLASSES[size]} ${className}`.trim()}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_CLASSES[tone]}`}
          aria-hidden="true"
        />
      )}
      {icon && <span className="shrink-0 inline-flex">{icon}</span>}
      <span>{children}</span>
    </span>
  )
}

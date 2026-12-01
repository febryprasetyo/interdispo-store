import type { ReactNode } from "react"

export interface AdminPageHeaderProps {
  /** Short uppercase eyebrow label above the page title. */
  badge?: string
  /** Optional icon rendered alongside the eyebrow badge. */
  badgeIcon?: ReactNode
  /** Main page title. */
  title: string
  /** Optional descriptive subtitle. */
  subtitle?: string
  /** Right-hand action buttons or controls. */
  actions?: ReactNode
  /** Visual variant: clinical navy-teal gradient banner or clean surface card. */
  variant?: "gradient" | "surface"
  className?: string
}

/**
 * Reusable clinical page header banner supporting both Light and Dark Clinical Mode.
 */
export function AdminPageHeader({
  badge,
  badgeIcon,
  title,
  subtitle,
  actions,
  variant = "gradient",
  className = "",
}: AdminPageHeaderProps) {
  const isGradient = variant === "gradient"

  return (
    <div
      className={`w-full rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
        isGradient ? "" : "border shadow-sm"
      } ${className}`.trim()}
      style={
        isGradient
          ? {
              background:
                "linear-gradient(135deg, #01244d 0%, #014ea2 62%, #048987 100%)",
              color: "#ffffff",
            }
          : {
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }
      }
    >
      <div className="flex flex-col gap-1.5 min-w-0">
        {badge ? (
          <div
            className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${
              isGradient ? "text-sky-200" : ""
            }`}
            style={isGradient ? undefined : { color: "var(--id-teal)" }}
          >
            {badgeIcon ? <span className="shrink-0">{badgeIcon}</span> : null}
            <span>{badge}</span>
          </div>
        ) : null}

        <h1
          className={`text-xl sm:text-2xl font-bold tracking-tight ${
            isGradient ? "text-white" : ""
          }`}
          style={isGradient ? undefined : { color: "var(--id-heading)" }}
        >
          {title}
        </h1>

        {subtitle ? (
          <p
            className={`text-sm max-w-2xl leading-relaxed ${
              isGradient ? "text-slate-200" : ""
            }`}
            style={isGradient ? undefined : { color: "var(--id-text-muted)" }}
          >
            {subtitle}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      ) : null}
    </div>
  )
}

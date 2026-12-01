import type { ReactNode } from "react"

export interface SectionCardProps {
  /** Optional step/section number badge displayed before the title. */
  number?: number | string
  title: string
  subtitle?: string
  /** Optional right-hand header actions. */
  actions?: ReactNode
  children: ReactNode
  className?: string
}

/**
 * Reusable clinical section card container for forms and CMS panels.
 */
export function SectionCard({
  number,
  title,
  subtitle,
  actions,
  children,
  className = "",
}: SectionCardProps) {
  return (
    <section
      className={`rounded-xl border p-5 sm:p-6 shadow-sm space-y-5 ${className}`.trim()}
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
        color: "var(--id-text)",
      }}
    >
      <div
        className="flex items-start justify-between gap-3 pb-4 border-b"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div className="flex items-start gap-3 min-w-0">
          {number !== undefined ? (
            <span
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold shrink-0"
              style={{
                backgroundColor: "var(--id-tint)",
                color: "var(--id-primary)",
                border: "1px solid var(--id-badge-blue-border)",
              }}
            >
              {number}
            </span>
          ) : null}

          <div className="min-w-0">
            <h2
              className="text-base font-bold leading-snug"
              style={{ color: "var(--id-heading)" }}
            >
              {title}
            </h2>
            {subtitle ? (
              <p
                className="text-xs mt-0.5 leading-relaxed"
                style={{ color: "var(--id-text-muted)" }}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {children}
    </section>
  )
}

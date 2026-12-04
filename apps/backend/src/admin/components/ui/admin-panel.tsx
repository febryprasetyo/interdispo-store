import type { ReactNode } from "react"

export interface AdminPanelProps {
  title?: string
  description?: string
  /** Rendered before the title, e.g. a step number (used by `SectionCard`). */
  leading?: ReactNode
  actions?: ReactNode
  /** "flush" removes body padding, for tables and lists that run edge to edge. */
  padding?: "default" | "flush"
  children: ReactNode
  className?: string
  bodyClassName?: string
}

/**
 * Flat container: 1px `--border-base`, 8px radius, `--bg-base`, no shadow (TDD §3.3).
 * Replaces the old large-radius bordered card with a drop shadow.
 */
export function AdminPanel({
  title,
  description,
  leading,
  actions,
  padding = "default",
  children,
  className = "",
  bodyClassName = "",
}: AdminPanelProps) {
  const hasHeader = Boolean(title || description || actions || leading)

  return (
    <section
      className={`rounded-lg border border-ui-border-base bg-ui-bg-base text-ui-fg-base ${className}`.trim()}
    >
      {hasHeader ? (
        <header className="flex items-start justify-between gap-3 border-b border-ui-border-base px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            {leading ? <div className="shrink-0">{leading}</div> : null}
            <div className="min-w-0">
              {title ? (
                <h2 className="text-base font-semibold leading-6 text-[var(--id-heading)]">{title}</h2>
              ) : null}
              {description ? (
                <p className="mt-0.5 text-[13px] leading-5 text-ui-fg-subtle">{description}</p>
              ) : null}
            </div>
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={`${padding === "flush" ? "" : "p-5"} ${bodyClassName}`.trim()}>{children}</div>
    </section>
  )
}

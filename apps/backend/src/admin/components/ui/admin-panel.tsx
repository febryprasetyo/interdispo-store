import { useId, useState, type ReactNode } from "react"
import { ChevronDownMini } from "./admin-icons"

export interface AdminPanelProps {
  title?: string
  description?: string
  /** Rendered before the title, e.g. a step number (used by `SectionCard`). */
  leading?: ReactNode
  actions?: ReactNode
  /** "flush" removes body padding, for tables and lists that run edge to edge. */
  padding?: "default" | "flush"
  /** Header toggles the body open/closed. The body stays mounted, so unsaved input is kept. */
  collapsible?: boolean
  /** Initial state when `collapsible` (default open). */
  defaultOpen?: boolean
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
  collapsible = false,
  defaultOpen = true,
  children,
  className = "",
  bodyClassName = "",
}: AdminPanelProps) {
  const hasHeader = Boolean(title || description || actions || leading)
  const [open, setOpen] = useState(defaultOpen)
  const bodyId = useId()
  const isOpen = !collapsible || open

  const heading = (
    <div className="flex min-w-0 items-start gap-3">
      {leading ? <div className="shrink-0">{leading}</div> : null}
      <div className="min-w-0">
        {title ? <h2 className="text-base font-semibold leading-6 text-[var(--id-heading)]">{title}</h2> : null}
        {description ? <p className="mt-0.5 text-[13px] leading-5 text-ui-fg-subtle">{description}</p> : null}
      </div>
    </div>
  )

  return (
    <section
      className={`rounded-lg border border-ui-border-base bg-ui-bg-base text-ui-fg-base ${className}`.trim()}
    >
      {hasHeader ? (
        <header
          className={`flex items-start justify-between gap-3 px-5 py-4${isOpen ? " border-b border-ui-border-base" : ""}`}
        >
          {collapsible ? (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls={bodyId}
              className="flex min-w-0 flex-1 items-start gap-2 text-left"
            >
              <span className="flex-1 min-w-0">{heading}</span>
              <span
                className="mt-0.5 shrink-0 text-ui-fg-muted transition-transform"
                style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)" }}
                aria-hidden="true"
              >
                <ChevronDownMini />
              </span>
            </button>
          ) : (
            heading
          )}
          {actions && isOpen ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div id={bodyId} hidden={!isOpen} className={`${padding === "flush" ? "" : "p-5"} ${bodyClassName}`.trim()}>
        {children}
      </div>
    </section>
  )
}

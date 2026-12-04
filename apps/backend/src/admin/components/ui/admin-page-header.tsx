import type { ReactNode } from "react"

export interface AdminPageHeaderProps {
  /** Main page title. */
  title: string
  /** Optional descriptive subtitle. */
  subtitle?: string
  /** Right-hand action buttons or controls. */
  actions?: ReactNode
  /** @deprecated Fase 2 — ignored (eyebrow labels removed), removed in Fase 6. */
  badge?: string
  /** @deprecated Fase 2 — ignored, removed in Fase 6. */
  badgeIcon?: ReactNode
  /** @deprecated Fase 2 — "gradient" renders the same as "surface". */
  variant?: "gradient" | "surface"
  className?: string
}

/**
 * Plain page header (TDD §3.1): no card, no gradient. Title 24/32 bold in `--id-heading`,
 * subtitle 13/20 in `--fg-subtle`, actions aligned right. The breadcrumb lives in Medusa's top bar.
 */
export function AdminPageHeader({ title, subtitle, actions, className = "" }: AdminPageHeaderProps) {
  return (
    <header
      className={`flex w-full flex-col gap-3 lg:flex-row lg:items-end lg:justify-between ${className}`.trim()}
    >
      <div className="min-w-0">
        <h1 className="text-2xl font-bold leading-8 text-[var(--id-heading)]">{title}</h1>
        {subtitle ? <p className="mt-1 max-w-2xl text-[13px] leading-5 text-ui-fg-subtle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}

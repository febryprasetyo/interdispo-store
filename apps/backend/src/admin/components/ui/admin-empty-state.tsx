import type { ReactNode } from "react"

export interface AdminEmptyStateProps {
  title: string
  /** Say what to do next, not an apology. */
  description?: string
  action?: ReactNode
  icon?: ReactNode
  className?: string
}

/** Empty list / no-result state with a call to action (TDD §3.7). */
export function AdminEmptyState({ title, description, action, icon, className = "" }: AdminEmptyStateProps) {
  return (
    <div className={`flex flex-col items-center gap-1 px-6 py-12 text-center ${className}`.trim()}>
      {icon ? <div className="mb-2 text-ui-fg-muted">{icon}</div> : null}
      <p className="text-sm font-semibold text-ui-fg-base">{title}</p>
      {description ? <p className="max-w-md text-[13px] leading-5 text-ui-fg-subtle">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  )
}

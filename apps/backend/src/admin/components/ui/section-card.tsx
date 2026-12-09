import type { ReactNode } from "react"
import { AdminPanel } from "./admin-panel"

export interface SectionCardProps {
  /** Optional step/section number badge displayed before the title. */
  number?: number | string
  title: string
  subtitle?: string
  /** Optional right-hand header actions. */
  actions?: ReactNode
  /** Header opens/closes the section. Defaults to true for numbered sections. */
  collapsible?: boolean
  defaultOpen?: boolean
  children: ReactNode
  className?: string
}

/** Form / CMS section built on `AdminPanel`, with an optional step number (TDD §3.4). */
export function SectionCard({
  number,
  title,
  subtitle,
  actions,
  collapsible,
  defaultOpen = true,
  children,
  className = "",
}: SectionCardProps) {
  const leading =
    number !== undefined ? (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-ui-bg-highlight text-xs font-semibold text-ui-fg-interactive">
        {number}
      </span>
    ) : undefined

  return (
    <AdminPanel
      title={title}
      description={subtitle}
      leading={leading}
      actions={actions}
      collapsible={collapsible ?? number !== undefined}
      defaultOpen={defaultOpen}
      className={className}
      bodyClassName="space-y-5"
    >
      {children}
    </AdminPanel>
  )
}

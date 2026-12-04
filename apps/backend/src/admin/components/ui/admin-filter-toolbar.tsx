import { Input } from "@medusajs/ui"
import type { ReactNode } from "react"

export interface AdminFilterToolbarSearch {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export interface AdminFilterToolbarProps {
  search?: AdminFilterToolbarSearch
  /** Selects, segmented controls, chips. */
  filters?: ReactNode
  /** Right-aligned actions (export, bulk actions). */
  actions?: ReactNode
  className?: string
}

/** One row above a table: search, filters, actions (TDD §3.7). Sits inside a flush `AdminPanel`. */
export function AdminFilterToolbar({ search, filters, actions, className = "" }: AdminFilterToolbarProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-2 border-b border-ui-border-base px-5 py-3 ${className}`.trim()}
    >
      {search ? (
        <div className="w-full sm:w-64">
          <Input
            type="search"
            size="small"
            value={search.value}
            placeholder={search.placeholder ?? "Cari"}
            onChange={(event) => search.onChange(event.target.value)}
          />
        </div>
      ) : null}
      {filters ? <div className="flex flex-wrap items-center gap-2">{filters}</div> : null}
      {actions ? <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

import type { ReactNode } from "react"

export interface EmptyStateCardProps {
  icon?: ReactNode
  title: string
  description?: string
  actions?: ReactNode
  children?: ReactNode
  className?: string
}

/**
 * Reusable empty-state panel for catalog search, orders, tracking, and articles.
 */
export function EmptyStateCard({
  icon,
  title,
  description,
  actions,
  children,
  className = "",
}: EmptyStateCardProps) {
  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center ${className}`.trim()}
    >
      {icon && (
        <div className="w-14 h-14 rounded-full bg-[#EEF5FC] text-[#014EA2] flex items-center justify-center mx-auto mb-4">
          {icon}
        </div>
      )}

      <h2 className="text-lg font-bold text-[#01244D] mb-2">{title}</h2>

      {description && (
        <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
          {description}
        </p>
      )}

      {children}

      {actions && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
          {actions}
        </div>
      )}
    </div>
  )
}

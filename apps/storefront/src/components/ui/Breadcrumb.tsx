import Link from "next/link"
import { ChevronRight } from "lucide-react"

export interface BreadcrumbItem {
  label: string
  href?: string
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[]
  className?: string
  maxLastItemWidthClassName?: string
}

/**
 * Reusable clinical storefront breadcrumb navigation.
 */
export function Breadcrumb({
  items,
  className = "",
  maxLastItemWidthClassName = "max-w-[220px] sm:max-w-md",
}: BreadcrumbProps) {
  if (items.length === 0) return null

  return (
    <nav
      aria-label="Breadcrumb"
      className={`hidden sm:flex items-center flex-wrap gap-1.5 text-xs font-medium text-slate-500 ${className}`.trim()}
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1
        return (
          <span
            key={`${item.label}-${idx}`}
            className="inline-flex items-center gap-1.5 min-w-0"
          >
            {idx > 0 && (
              <ChevronRight
                className="w-3.5 h-3.5 text-slate-400 shrink-0"
                aria-hidden="true"
              />
            )}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="hover:text-[#014EA2] transition-colors whitespace-nowrap"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? "page" : undefined}
                className={`text-[#01244D] font-semibold truncate ${
                  isLast ? maxLastItemWidthClassName : ""
                }`.trim()}
              >
                {item.label}
              </span>
            )}
          </span>
        )
      })}
    </nav>
  )
}

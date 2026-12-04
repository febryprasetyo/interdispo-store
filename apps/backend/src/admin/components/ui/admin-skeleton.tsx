export interface AdminSkeletonProps {
  /** Number of stacked bars (defaults to 1). */
  lines?: number
  /** Bar height in px (defaults to 14). */
  height?: number
  /** Width of a single bar, e.g. "6rem" or "60%". Ignored when lines > 1. */
  width?: string
  className?: string
}

/**
 * Loading placeholder that replaces "..." / "Memuat..." text (TDD §3.7).
 * The only component allowed to use `animate-pulse` (guard rule `pulse`).
 */
export function AdminSkeleton({ lines = 1, height = 14, width, className = "" }: AdminSkeletonProps) {
  return (
    <span aria-hidden="true" className={`flex w-full flex-col gap-2 ${className}`.trim()}>
      {Array.from({ length: lines }, (_, i) => (
        <span
          key={i}
          className="block animate-pulse rounded bg-ui-bg-component"
          style={{
            height,
            width: lines > 1 ? (i === lines - 1 ? "60%" : "100%") : (width ?? "100%"),
          }}
        />
      ))}
    </span>
  )
}

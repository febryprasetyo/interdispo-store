import type { CSSProperties, ReactNode } from "react"

/**
 * Primitif skeleton bersama untuk seluruh state loading Storefront.
 * Ukuran ditentukan lewat `className` (Tailwind) agar mudah disamakan
 * dengan dimensi konten asli sehingga layout tidak melompat saat data tiba.
 */

export interface SkeletonProps {
  className?: string
  style?: CSSProperties
  /** Nada warna: `default` di atas latar putih, `soft` di atas latar abu/biru muda. */
  tone?: "default" | "soft"
}

const TONE_CLASS: Record<NonNullable<SkeletonProps["tone"]>, string> = {
  default: "bg-slate-200/80",
  soft: "bg-slate-200/60",
}

/** Blok dasar beranimasi pulse. */
export function Skeleton({ className = "", style, tone = "default" }: SkeletonProps) {
  // Hindari konflik utilitas Tailwind: radius/latar dari className menggantikan default.
  const hasRadius = /(^|\s)rounded(-|\s|$)/.test(className)
  const hasBg = /(^|\s)bg-/.test(className)
  return (
    <div
      aria-hidden="true"
      style={style}
      className={`animate-pulse ${hasRadius ? "" : "rounded-md"} ${hasBg ? "" : TONE_CLASS[tone]} ${className}`}
    />
  )
}

export interface SkeletonTextProps {
  /** Jumlah baris teks. */
  lines?: number
  /** Lebar tiap baris (Tailwind width class); baris terakhir memakai elemen terakhir. */
  widths?: string[]
  /** Tinggi baris (Tailwind height class), default setara teks 14px. */
  lineClassName?: string
  className?: string
}

const DEFAULT_WIDTHS = ["w-full", "w-11/12", "w-4/5", "w-2/3"]

/** Beberapa baris teks dengan lebar bervariasi yang realistis. */
export function SkeletonText({
  lines = 3,
  widths = DEFAULT_WIDTHS,
  lineClassName = "h-3.5",
  className = "",
}: SkeletonTextProps) {
  return (
    <div aria-hidden="true" className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => {
        const isLast = i === lines - 1 && lines > 1
        const width = isLast ? widths[widths.length - 1] : widths[i % widths.length]
        return <Skeleton key={i} className={`${lineClassName} ${width}`} />
      })}
    </div>
  )
}

/** Avatar / ikon bulat. Ukuran lewat className, mis. `w-10 h-10`. */
export function SkeletonCircle({ className = "w-10 h-10" }: { className?: string }) {
  return <Skeleton className={`rounded-full shrink-0 ${className}`} />
}

/** Bingkai kartu putih standar Storefront berisi skeleton. */
export function SkeletonCard({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div aria-hidden="true" className={`bg-white border border-[#E2E8F0] ${className}`}>
      {children}
    </div>
  )
}

/** Pembungkus region loading yang dapat diakses (aria-busy + label pembaca layar). */
export function SkeletonRegion({
  label,
  children,
  className = "",
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}

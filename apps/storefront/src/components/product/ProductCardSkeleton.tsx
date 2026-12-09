import { Skeleton } from "@/components/ui"

/**
 * Skeleton kartu produk yang meniru struktur `ProductCard`
 * (gambar 1:1, pill varian + kemasan, judul 2 baris, harga, status stok, tombol).
 */
export function ProductCardSkeleton({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div
        aria-hidden="true"
        className="bg-white border border-[#E2E8F0] rounded-xl sm:rounded-2xl overflow-hidden flex flex-col justify-between h-full"
      >
        <div>
          <Skeleton className="aspect-square w-full rounded-none" tone="soft" />
          <div className="px-2 pt-1.5 sm:px-3 sm:pt-2.5 space-y-1.5">
            <Skeleton className="h-3 sm:h-3.5 w-full" />
            <Skeleton className="h-3 sm:h-3.5 w-3/4" />
            <Skeleton className="h-2.5 sm:h-3 w-1/2" />
          </div>
        </div>
        <div className="px-2 pb-2 pt-1.5 sm:px-3 sm:pb-3 sm:pt-2 flex items-center justify-between gap-2">
          <Skeleton className="h-4 sm:h-5 w-20 sm:w-24" />
          <Skeleton className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className="bg-white border border-[#E2E8F0] rounded-xl sm:rounded-2xl overflow-hidden shadow-[0_2px_8px_rgba(15,23,42,0.04)] flex flex-col justify-between h-full"
    >
      <div>
        <Skeleton className="aspect-square w-full rounded-none" tone="soft" />
        <div className="px-2 pt-2 sm:px-3.5 sm:pt-3">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Skeleton className="h-4 sm:h-[18px] w-12 sm:w-16 rounded" />
            <Skeleton className="h-3 w-14 sm:w-20" />
          </div>
          <div className="mt-1.5 sm:mt-2.5 space-y-1.5 sm:space-y-2">
            <Skeleton className="h-3 sm:h-4 w-full" />
            <Skeleton className="h-3 sm:h-4 w-2/3" />
          </div>
        </div>
      </div>
      <div className="px-2 pb-2 mt-2 sm:px-3.5 sm:pb-3.5 sm:mt-3">
        <div className="flex items-baseline gap-1.5 sm:gap-2">
          <Skeleton className="h-4 sm:h-5 w-20 sm:w-28" />
          <Skeleton className="h-2.5 sm:h-3 w-10 sm:w-14" tone="soft" />
        </div>
        <div className="mt-1.5 sm:mt-3 flex items-center gap-1.5">
          <Skeleton className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full" />
          <Skeleton className="h-2.5 sm:h-3 w-16 sm:w-20" />
        </div>
        <Skeleton className="mt-2 sm:mt-3 w-full h-[30px] sm:h-[44px] rounded-lg sm:rounded-xl" />
      </div>
    </div>
  )
}

/** Grid berisi beberapa `ProductCardSkeleton`. */
export function ProductGridSkeleton({
  count = 8,
  className = "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4",
  compact = false,
}: {
  count?: number
  className?: string
  compact?: boolean
}) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} compact={compact} />
      ))}
    </div>
  )
}

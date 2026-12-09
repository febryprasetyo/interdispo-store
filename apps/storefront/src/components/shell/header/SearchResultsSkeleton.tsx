import { Skeleton, SkeletonRegion } from "@/components/ui"

/** Skeleton dropdown pencarian cepat: header hasil + baris thumbnail, judul, meta, harga. */
export function SearchResultsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <SkeletonRegion label="Mencari produk">
      <div className="px-3.5 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-3 w-24" tone="soft" />
      </div>
      <ul className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <li key={i} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Skeleton className="w-10 h-10 rounded-md" tone="soft" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <Skeleton className={`h-3.5 ${["w-3/4", "w-2/3", "w-4/5", "w-1/2"][i % 4]}`} />
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-20 rounded" />
                  <Skeleton className="h-3 w-12" tone="soft" />
                  <Skeleton className="h-3 w-14" tone="soft" />
                </div>
              </div>
            </div>
            <Skeleton className="h-4 w-20 shrink-0" />
          </li>
        ))}
      </ul>
    </SkeletonRegion>
  )
}

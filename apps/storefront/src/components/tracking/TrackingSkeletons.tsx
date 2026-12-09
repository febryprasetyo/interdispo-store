import { Skeleton, SkeletonCircle, SkeletonRegion, SkeletonText } from "@/components/ui"

const CARD = "bg-white border border-slate-200 rounded-2xl p-5 sm:p-6"

function StatusCardSkeleton() {
  return (
    <div className={CARD}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" tone="soft" />
          <Skeleton className="h-7 sm:h-8 w-44" />
          <Skeleton className="h-3 w-48" tone="soft" />
        </div>
        <div className="flex flex-col sm:items-end gap-2">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-20" tone="soft" />
            <Skeleton className="h-4 w-32" />
          </div>
        ))}
      </div>
    </div>
  )
}

function TimelineCardSkeleton() {
  return (
    <div className={CARD}>
      <div className="flex items-center justify-between gap-2 mb-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-28" tone="soft" />
      </div>
      <ol className="space-y-6">
        {[0, 1, 2].map((i) => (
          <li key={i} className="flex gap-4">
            <SkeletonCircle className="w-8 h-8" />
            <div className="flex-1 min-w-0 pt-0.5 space-y-1.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <Skeleton className={`h-3.5 ${["w-44", "w-36", "w-52"][i]}`} />
                <Skeleton className="h-3 w-32" tone="soft" />
              </div>
              <Skeleton className="h-3 w-4/5" tone="soft" />
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Ringkasan rincian biaya (baris label + nominal) yang dipakai di pelacakan & pembayaran. */
export function CostSummaryRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex justify-between gap-4">
          <Skeleton className={`h-3 ${["w-20", "w-24", "w-28", "w-16"][i % 4]}`} tone="soft" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
      <div className="flex justify-between gap-4 pt-2 border-t border-slate-200">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-28" />
      </div>
    </div>
  )
}

function ItemsSummarySkeleton() {
  return (
    <div className={CARD}>
      <Skeleton className="h-4 w-36 mb-4" />
      <ul className="divide-y divide-slate-200">
        {[0, 1].map((i) => (
          <li key={i} className="py-3 flex items-center justify-between gap-4">
            <div className="flex-1 space-y-1.5">
              <Skeleton className={`h-3.5 ${i ? "w-1/2" : "w-2/3"}`} />
              <Skeleton className="h-3 w-24" tone="soft" />
            </div>
            <Skeleton className="h-4 w-24" />
          </li>
        ))}
      </ul>
      <div className="mt-4 pt-4 border-t border-slate-200">
        <CostSummaryRowsSkeleton />
      </div>
    </div>
  )
}

/** Skeleton hasil pelacakan: kartu status, linimasa kurir, ringkasan item. */
export function TrackingResultSkeleton() {
  return (
    <SkeletonRegion label="Mencari pesanan" className="block space-y-6">
      <StatusCardSkeleton />
      <TimelineCardSkeleton />
      <ItemsSummarySkeleton />
    </SkeletonRegion>
  )
}

/** Skeleton halaman lacak pesanan (hero + formulir pencarian). */
export function TrackingPageSkeleton() {
  return (
    <SkeletonRegion label="Memuat halaman pelacakan pesanan" className="block bg-[#F8FAFC] min-h-screen pb-16">
      <section className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col items-center">
          <Skeleton className="h-7 w-44 rounded-full bg-white mb-3" />
          <Skeleton className="h-7 sm:h-9 w-64 sm:w-96" />
          <SkeletonText lines={2} widths={["w-72 sm:w-[28rem]", "w-48"]} className="mt-3 flex flex-col items-center" />
        </div>
      </section>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <Skeleton className="h-3 w-56" tone="soft" />
            <Skeleton className="h-11 w-full sm:w-44 rounded-xl" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  )
}

import { Skeleton, SkeletonRegion } from "@/components/ui"
import { ProductGridSkeleton } from "@/components/product/ProductCardSkeleton"

/** Skeleton satu grup filter (judul akordeon + baris opsi). */
function FilterGroupSkeleton({ rows, withCount = true }: { rows: number; withCount?: boolean }) {
  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      <div className="px-4 py-3 bg-[#F8FAFC] flex items-center justify-between">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-4 w-4 rounded" />
      </div>
      <div className="p-3 space-y-1">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="min-h-[38px] px-3 flex items-center justify-between gap-2">
            <Skeleton className={`h-3 ${["w-28", "w-36", "w-24", "w-32", "w-20"][i % 5]}`} />
            {withCount ? <Skeleton className="h-4 w-7 rounded-full" tone="soft" /> : null}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Skeleton halaman katalog: hero, panel filter, toolbar urutan, dan grid kartu produk. */
export function CatalogPageSkeleton() {
  return (
    <SkeletonRegion label="Memuat katalog produk" className="bg-[#F8FAFC] min-h-screen pb-16">
      <section className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="hidden sm:flex items-center gap-2 mb-3">
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-3 rounded-full" tone="soft" />
            <Skeleton className="h-3 w-16" />
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl w-full">
              <div className="flex items-center gap-2.5 mb-2.5">
                <Skeleton className="h-7 sm:h-9 w-52 sm:w-72" />
                <Skeleton className="h-6 w-20 rounded-full" tone="soft" />
              </div>
              <Skeleton className="h-3.5 w-full max-w-xl" />
              <Skeleton className="h-3.5 w-2/3 max-w-md mt-2" />
            </div>
            <div className="w-full md:w-80 flex items-center gap-2">
              <Skeleton className="h-11 flex-1 rounded-lg bg-white" />
              <Skeleton className="h-11 w-16 rounded-lg" />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <aside className="hidden lg:flex flex-col w-72 shrink-0 bg-white border border-slate-200 rounded-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-3.5 w-24" />
              </div>
              <Skeleton className="h-3 w-12" tone="soft" />
            </div>
            <div className="p-4 space-y-4">
              <FilterGroupSkeleton rows={5} />
              <FilterGroupSkeleton rows={2} withCount={false} />
              <FilterGroupSkeleton rows={3} withCount={false} />
            </div>
          </aside>

          <div className="flex-1 w-full min-w-0">
            <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <Skeleton className="h-11 w-24 rounded-lg lg:hidden" />
                <Skeleton className="h-3.5 w-40" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-3 w-14" tone="soft" />
                <Skeleton className="h-11 flex-1 sm:flex-none sm:w-44 rounded-lg" />
              </div>
            </div>
            <ProductGridSkeleton count={8} />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  )
}

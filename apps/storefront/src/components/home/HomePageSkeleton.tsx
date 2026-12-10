import { Skeleton, SkeletonCircle, SkeletonRegion, SkeletonText } from "@/components/ui"
import { ProductCardSkeleton, ProductGridSkeleton } from "@/components/product/ProductCardSkeleton"

function SectionHeadingSkeleton({ withSub = false }: { withSub?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-1.5">
        <Skeleton className="h-5 w-52 sm:w-64" />
        {withSub ? <Skeleton className="h-3 w-40 sm:w-56" tone="soft" /> : null}
      </div>
      <Skeleton className="h-3.5 w-20" />
    </div>
  )
}

/** Skeleton beranda: hero 2:1, pilar kepercayaan, kategori, promo, terlaris, showcase, edukasi. */
export function HomePageSkeleton() {
  return (
    <SkeletonRegion
      label="Memuat beranda"
      className="block max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 pt-0 pb-6 sm:py-7 space-y-6 sm:space-y-10"
    >
      {/* Hero */}
      <div className="relative -mx-4 sm:mx-0">
        <Skeleton className="w-full aspect-[2/1] md:aspect-[4/1] rounded-none sm:rounded-2xl" tone="soft" />
      </div>

      {/* Trust pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-start gap-3.5 p-4 rounded-xl bg-white border border-[#E2E8F0]">
            <Skeleton className="w-11 h-11 rounded-lg shrink-0" />
            <div className="flex-1 min-w-0 space-y-2 pt-0.5">
              <Skeleton className="h-3.5 w-3/5" />
              <SkeletonText lines={2} widths={["w-full", "w-4/5"]} lineClassName="h-2.5" className="space-y-1.5!" />
            </div>
          </div>
        ))}
      </div>

      {/* Category circles */}
      <section className="space-y-4">
        <SectionHeadingSkeleton />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col items-center gap-2">
              <SkeletonCircle className="w-10 h-10" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-2.5 w-24" tone="soft" />
            </div>
          ))}
        </div>
      </section>

      {/* Best deals */}
      <section className="rounded-2xl bg-[#EEF5FC] border border-[#D4E4F7] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-5 w-48 sm:w-60" />
          </div>
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-5 w-6 rounded" />
            ))}
          </div>
        </div>
        <ProductGridSkeleton
          count={5}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-4"
        />
      </section>

      {/* Best sellers */}
      <section className="space-y-4">
        <SectionHeadingSkeleton withSub />
        <div className="flex gap-3.5 sm:gap-4 overflow-hidden pb-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="shrink-0 w-[calc(50%-7px)] sm:w-[calc(33.333%-10px)] lg:w-[calc(25%-12px)] 2xl:w-[calc(20%-13px)]"
            >
              <ProductCardSkeleton />
            </div>
          ))}
        </div>
      </section>

      {/* Category showcase */}
      <section className="space-y-3">
        <SectionHeadingSkeleton />
        <div className="flex flex-col lg:flex-row gap-3.5 items-stretch">
          <div className="w-full lg:w-[404px] h-[232px] shrink-0 rounded-2xl border border-[#E2E8F0] bg-white px-6 py-6 flex items-center">
            <div className="flex flex-col gap-3 w-[54%]">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-10 w-32 rounded-full mt-1" />
            </div>
          </div>
          <ProductGridSkeleton
            compact
            count={4}
            className="flex-1 w-full grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3"
          />
        </div>
      </section>

      {/* Health tips */}
      <section className="space-y-4">
        <SectionHeadingSkeleton />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
              <Skeleton className="h-40 w-full rounded-none" tone="soft" />
              <div className="p-4 space-y-2">
                <Skeleton className="h-2.5 w-20" tone="soft" />
                <Skeleton className="h-3.5 w-11/12" />
                <SkeletonText lines={2} widths={["w-full", "w-3/5"]} lineClassName="h-2.5" className="space-y-1.5!" />
                <Skeleton className="h-3 w-32 mt-3" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </SkeletonRegion>
  )
}

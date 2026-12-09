import { Skeleton, SkeletonRegion, SkeletonText } from "@/components/ui"
import { ProductGridSkeleton } from "./ProductCardSkeleton"

function GallerySkeleton() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <Skeleton className="aspect-square w-full rounded-none" tone="soft" />
      <div className="p-3 sm:p-4 border-t border-slate-100 flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="w-16 h-16 rounded-lg" />
        ))}
      </div>
    </div>
  )
}

function PurchaseBoxSkeleton() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex items-center flex-wrap gap-2">
        <Skeleton className="h-7 w-40 rounded-md" />
        <Skeleton className="h-7 w-28 rounded-md" />
        <Skeleton className="h-7 w-20 rounded-full" tone="soft" />
      </div>
      <div className="space-y-2.5">
        <Skeleton className="h-6 sm:h-7 w-full" />
        <Skeleton className="h-6 sm:h-7 w-3/5" />
        <Skeleton className="h-3 w-36 mt-3" tone="soft" />
      </div>
      <div className="bg-[#EEF5FC] border border-slate-200 rounded-xl p-4 space-y-2.5">
        <div className="flex items-baseline gap-3">
          <Skeleton className="h-8 sm:h-9 w-40 sm:w-48" />
          <Skeleton className="h-4 w-20" tone="soft" />
          <Skeleton className="h-5 w-10 rounded" />
        </div>
        <Skeleton className="h-3 w-56 max-w-full" tone="soft" />
      </div>
      <Skeleton className="h-8 w-44 rounded-lg" />
      <div className="space-y-2.5">
        <Skeleton className="h-3 w-24" />
        <div className="flex flex-wrap gap-2">
          {["w-20", "w-24", "w-16", "w-28"].map((w, i) => (
            <Skeleton key={i} className={`h-11 ${w} rounded-lg`} />
          ))}
        </div>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-11 w-[136px] rounded-lg" />
        </div>
        <Skeleton className="h-4 w-36" />
      </div>
      <div className="space-y-3 pt-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
      <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-start gap-2">
            <Skeleton className="w-4 h-4 rounded-full" />
            <SkeletonText lines={2} widths={["w-full", "w-2/3"]} lineClassName="h-3" className="flex-1" />
          </div>
        ))}
      </div>
    </div>
  )
}

function AttributesSkeleton() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-200 bg-[#F8FAFC] px-2 sm:px-4 overflow-hidden">
        {["w-32", "w-28", "w-36", "w-28"].map((w, i) => (
          <div key={i} className="min-h-[48px] px-4 flex items-center gap-2 shrink-0">
            <Skeleton className="w-4 h-4 rounded" />
            <Skeleton className={`h-3.5 ${w}`} />
          </div>
        ))}
      </div>
      <div className="p-5 sm:p-6 space-y-6">
        <div>
          <Skeleton className="h-4 w-40 mb-3" />
          <SkeletonText lines={3} />
        </div>
        <div>
          <Skeleton className="h-4 w-48 mb-3" />
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={`flex gap-4 px-4 py-3 ${i % 2 === 0 ? "bg-[#F8FAFC]" : "bg-white"} ${i > 0 ? "border-t border-slate-200" : ""}`}
              >
                <Skeleton className="h-3.5 w-2/5 sm:w-1/3 max-w-[160px]" />
                <Skeleton className={`h-3.5 ${["w-1/3", "w-1/2", "w-1/4", "w-2/5", "w-1/3"][i]}`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Skeleton halaman detail produk: breadcrumb, galeri, kotak beli, tab atribut, produk terkait. */
export function ProductDetailSkeleton() {
  return (
    <SkeletonRegion label="Memuat detail produk" className="bg-[#F8FAFC] min-h-screen pb-28 lg:pb-16">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center gap-2 h-[47px]">
          {["w-14", "w-14", "w-24", "w-40"].map((w, i) => (
            <Skeleton key={i} className={`h-3 ${w}`} />
          ))}
        </div>
      </div>
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-5">
            <GallerySkeleton />
          </div>
          <div className="lg:col-span-7">
            <PurchaseBoxSkeleton />
          </div>
        </section>
        <AttributesSkeleton />
        <section className="pt-4">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="space-y-2">
              <Skeleton className="h-5 sm:h-6 w-56 sm:w-72" />
              <Skeleton className="h-3 w-44 sm:w-60" tone="soft" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
          <ProductGridSkeleton count={4} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" />
        </section>
      </div>
    </SkeletonRegion>
  )
}

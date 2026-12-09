import { Skeleton, SkeletonCircle, SkeletonRegion, SkeletonText } from "@/components/ui"
import { ProductGridSkeleton } from "@/components/product/ProductCardSkeleton"

/** Hero biru muda standar halaman konten (pill, judul, deskripsi). */
function PageHeroSkeleton({ narrow = false }: { narrow?: boolean }) {
  return (
    <section className="bg-[#EEF5FC] border-b border-slate-200">
      <div
        className={`${narrow ? "max-w-4xl" : "max-w-[1536px]"} mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10`}
      >
        <div className="hidden sm:flex items-center gap-2 mb-4">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="max-w-3xl">
          <Skeleton className="h-7 w-32 rounded-full bg-white mb-3" />
          <Skeleton className="h-7 sm:h-9 w-4/5 sm:w-96" />
          <Skeleton className="h-3.5 sm:h-4 w-full max-w-2xl mt-3" />
          <Skeleton className="h-3.5 sm:h-4 w-2/3 max-w-lg mt-2" />
        </div>
      </div>
    </section>
  )
}

function ArticleCardSkeleton() {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
      <div className="relative">
        <Skeleton className="aspect-[16/9] w-full rounded-none" tone="soft" />
        <Skeleton className="absolute top-3 left-3 h-5 w-20 rounded-full bg-white" />
      </div>
      <div className="p-4 space-y-2">
        <Skeleton className="h-2.5 w-28" tone="soft" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-3/5" />
        <SkeletonText lines={2} widths={["w-full", "w-4/5"]} lineClassName="h-2.5" className="space-y-1.5! pt-1" />
      </div>
      <div className="px-4 pb-4">
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  )
}

/** Skeleton daftar artikel Edukasi (pencarian, chip topik, grid kartu artikel). */
export function ArticleListPageSkeleton() {
  return (
    <SkeletonRegion label="Memuat artikel edukasi" className="block bg-[#F8FAFC] min-h-screen pb-16">
      <PageHeroSkeleton />
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <Skeleton className="h-11 flex-1 max-w-xl rounded-lg" />
          <div className="flex flex-wrap gap-2">
            {["w-16", "w-24", "w-20", "w-28"].map((w, i) => (
              <Skeleton key={i} className={`h-9 ${w} rounded-full`} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <ArticleCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </SkeletonRegion>
  )
}

/** Skeleton detail artikel: tag, judul, meta, cover 16:9, paragraf, produk terkait. */
export function ArticleDetailPageSkeleton() {
  return (
    <SkeletonRegion label="Memuat artikel" className="block bg-[#F8FAFC] min-h-screen pb-16">
      <div className="hidden sm:flex max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 items-center gap-2">
        {["w-14", "w-16", "w-40"].map((w, i) => (
          <Skeleton key={i} className={`h-3 ${w}`} />
        ))}
      </div>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-8 sm:py-8 space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-7 sm:h-9 w-full" />
          <Skeleton className="h-7 sm:h-9 w-2/3" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-3 w-24" tone="soft" />
            <Skeleton className="h-3 w-20" tone="soft" />
          </div>
        </div>
        <Skeleton className="aspect-[16/9] w-full rounded-2xl" tone="soft" />
        <SkeletonText lines={2} widths={["w-full", "w-3/4"]} lineClassName="h-4" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-5 w-1/2" />
            <SkeletonText lines={4} />
          </div>
        ))}
      </div>
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <Skeleton className="h-5 w-48" />
        <ProductGridSkeleton count={4} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" />
      </div>
    </SkeletonRegion>
  )
}

/** Skeleton halaman info statis (hero sempit + kartu artikel CMS). */
export function InfoPageSkeleton() {
  return (
    <SkeletonRegion label="Memuat halaman" className="block bg-[#F8FAFC] min-h-screen pb-16">
      <PageHeroSkeleton narrow />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          {[4, 3, 5].map((lines, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-5 w-2/5" />
              <SkeletonText lines={lines} />
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  )
}

/** Skeleton halaman lokasi toko: kartu gudang + peta, kartu jam CS, grid jaminan. */
export function LocationPageSkeleton() {
  return (
    <SkeletonRegion label="Memuat lokasi toko" className="block bg-[#F8FAFC] min-h-screen pb-16">
      <PageHeroSkeleton />
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-start gap-3">
              <Skeleton className="w-11 h-11 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-3 w-1/3" tone="soft" />
              </div>
            </div>
            <SkeletonText lines={3} widths={["w-full", "w-5/6", "w-1/2"]} />
            <Skeleton className="w-full h-64 rounded-xl" tone="soft" />
            <div className="flex gap-3">
              <Skeleton className="h-11 flex-1 rounded-xl" />
              <Skeleton className="h-11 flex-1 rounded-xl" />
            </div>
          </div>
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-start gap-3">
              <Skeleton className="w-11 h-11 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/5" />
                <Skeleton className="h-3 w-2/5" tone="soft" />
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between px-4 py-3 ${i > 0 ? "border-t border-slate-200" : ""}`}
                >
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3.5 w-24" />
                </div>
              ))}
            </div>
            <div className="space-y-2.5">
              {[0, 1].map((i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <SkeletonCircle className="w-4 h-4" />
                  <Skeleton className="h-3.5 w-3/5" />
                </div>
              ))}
            </div>
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </section>
        <section>
          <Skeleton className="h-6 w-64 mb-2" />
          <Skeleton className="h-3.5 w-80 max-w-full mb-5" tone="soft" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <Skeleton className="w-10 h-10 rounded-lg" />
                <Skeleton className="h-3.5 w-3/5" />
                <SkeletonText lines={2} widths={["w-full", "w-4/5"]} lineClassName="h-3" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </SkeletonRegion>
  )
}

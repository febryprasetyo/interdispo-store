import { Skeleton, SkeletonRegion } from "@/components/ui"
import { PaymentChannelsSkeleton } from "./usePaymentChannels"

/**
 * Skeleton halaman pembayaran pesanan: banner status (nomor pesanan, total, hitung mundur),
 * daftar metode pembayaran, dan ringkasan pesanan di sidebar.
 */
export function PaymentPageSkeleton({ displayId }: { displayId: string }) {
  return (
    <SkeletonRegion
      label={`Memuat detail pembayaran pesanan #${displayId}`}
      className="block mx-auto max-w-[1536px] px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-12"
    >
      <div className="mb-6 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-32 rounded-full" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-6 sm:h-7 w-64 sm:w-80" />
            <Skeleton className="h-3.5 w-72 max-w-full" tone="soft" />
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {[0, 1].map((i) => (
              <div key={i} className="rounded-xl border border-[#15803D]/20 bg-white px-4 py-2.5 space-y-1.5">
                <Skeleton className="h-2.5 w-20" tone="soft" />
                <Skeleton className="h-6 w-32" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-72 max-w-full" tone="soft" />
          </div>
          <PaymentChannelsSkeleton rows={5} variant="grouped" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>

        <aside className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <Skeleton className="h-4 w-4 rounded" />
              <Skeleton className="h-4 w-36" />
            </div>
            <div className="divide-y divide-slate-100 py-3">
              {[0, 1].map((i) => (
                <div key={i} className="flex items-start justify-between gap-3 py-2 first:pt-0">
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className={`h-3.5 ${i ? "w-1/2" : "w-3/4"}`} />
                    <Skeleton className="h-3 w-20" tone="soft" />
                  </div>
                  <Skeleton className="h-3.5 w-20" />
                </div>
              ))}
            </div>
            <div className="space-y-2 border-t border-slate-200 pt-3">
              {["w-16", "w-24", "w-20"].map((w, i) => (
                <div key={i} className="flex justify-between gap-4">
                  <Skeleton className={`h-3 ${w}`} tone="soft" />
                  <Skeleton className="h-3 w-20" />
                </div>
              ))}
              <div className="flex justify-between gap-4 border-t border-slate-200 pt-2.5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-28" />
              </div>
            </div>
            <div className="mt-4 space-y-2 rounded-xl bg-[#F8FAFC] p-3.5">
              <Skeleton className="h-3 w-full" tone="soft" />
              <Skeleton className="h-3 w-4/5" tone="soft" />
            </div>
          </div>
        </aside>
      </div>
    </SkeletonRegion>
  )
}

import { Skeleton, SkeletonRegion } from "@/components/ui"

function FieldSkeleton({ labelWidth = "w-24" }: { labelWidth?: string }) {
  return (
    <div className="space-y-1.5">
      <Skeleton className={`h-3 ${labelWidth}`} />
      <Skeleton className="h-11 w-full rounded-lg" tone="soft" />
    </div>
  )
}

/** Skeleton kartu formulir ringkas (Masuk / Atur Ulang Sandi): header navy + field + tombol. */
export function AuthCardSkeleton({ fields = 2, label = "Memuat formulir" }: { fields?: number; label?: string }) {
  return (
    <SkeletonRegion
      label={label}
      className="min-h-[calc(100vh-140px)] bg-[#F8FAFC] py-12 px-4 flex items-center justify-center"
    >
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-[#01244D] px-6 py-6 flex flex-col items-center gap-2">
          <Skeleton className="h-5 w-56 bg-white/20" />
          <Skeleton className="h-3 w-64 max-w-full bg-white/10" />
        </div>
        <div className="p-6 space-y-4">
          {Array.from({ length: fields }).map((_, i) => (
            <FieldSkeleton key={i} labelWidth={i % 2 ? "w-20" : "w-28"} />
          ))}
          <Skeleton className="h-11 w-full rounded-lg" />
          <div className="pt-3 border-t border-slate-100 flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-48" tone="soft" />
            <Skeleton className="h-3 w-32" tone="soft" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  )
}

/** Skeleton halaman Daftar: panel navy (judul + pilar manfaat) dan formulir dua kolom. */
export function RegisterPageSkeleton() {
  return (
    <SkeletonRegion
      label="Memuat formulir pendaftaran"
      className="bg-[#F8FAFC] min-h-[calc(100vh-140px)] py-8 sm:py-14 px-4 sm:px-6 lg:px-8 flex items-center justify-center"
    >
      <div className="max-w-[1100px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E2E8F0] rounded-2xl shadow-xl overflow-hidden">
        <div className="lg:col-span-5 bg-[#01244D] p-7 sm:p-10 space-y-4">
          <Skeleton className="h-6 w-36 rounded-full bg-white/20" />
          <Skeleton className="h-7 sm:h-9 w-4/5 bg-white/20" />
          <Skeleton className="h-7 sm:h-9 w-3/5 bg-white/20" />
          <Skeleton className="h-3 w-full bg-white/10" />
          <div className="mt-8 space-y-4 hidden sm:block">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-start gap-3.5">
                <Skeleton className="w-9 h-9 rounded-lg bg-white/10" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-1/2 bg-white/20" />
                  <Skeleton className="h-3 w-4/5 bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-4">
          <div className="mb-6 space-y-2">
            <Skeleton className="h-6 sm:h-7 w-56" />
            <Skeleton className="h-3.5 w-72 max-w-full" tone="soft" />
          </div>
          <FieldSkeleton labelWidth="w-28" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldSkeleton />
            <FieldSkeleton labelWidth="w-32" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldSkeleton labelWidth="w-20" />
            <FieldSkeleton labelWidth="w-36" />
          </div>
          <Skeleton className="h-4 w-3/4" tone="soft" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </div>
    </SkeletonRegion>
  )
}

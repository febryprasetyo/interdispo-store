import { Skeleton, SkeletonCircle, SkeletonRegion, SkeletonText } from "@/components/ui"
import type { AccountTab } from "./types"

const PANEL = "bg-white border border-slate-200 rounded-xl shadow-xs"

/** Kartu statistik: ikon 48px, nilai, label, dan petunjuk. */
export function StatCardsSkeleton({ count = 3, withHint = true }: { count?: number; withHint?: boolean }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`${PANEL} p-5 flex items-center gap-4`}>
          <Skeleton className="w-12 h-12 rounded-xl shrink-0" />
          <div className="flex-1 min-w-0 space-y-1.5">
            <Skeleton className="h-5 sm:h-6 w-24" />
            <Skeleton className="h-3 w-20" tone="soft" />
            {withHint ? <Skeleton className="h-2.5 w-28" tone="soft" /> : null}
          </div>
        </div>
      ))}
    </div>
  )
}

/** Baris riwayat poin: judul + tanggal di kiri, nilai poin + badge status di kanan. */
export function PointsHistoryRowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul aria-hidden="true" className="divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-1.5">
            <Skeleton className={`h-3.5 ${["w-3/5", "w-1/2", "w-2/3", "w-2/5"][i % 4]}`} />
            <Skeleton className="h-3 w-28" tone="soft" />
          </div>
          <div className="shrink-0 flex flex-col items-end gap-1.5">
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-5 w-16 rounded-full" tone="soft" />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Linimasa pelacakan kurir (titik + status + catatan + waktu). */
export function TrackingTimelineSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="relative pl-6 border-l-2 border-slate-200 space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="relative space-y-1.5">
          <SkeletonCircle className="absolute -left-[31px] top-0.5 w-3.5 h-3.5 ring-2 ring-white" />
          <Skeleton className={`h-3 ${["w-40", "w-32", "w-44"][i % 3]}`} />
          <Skeleton className="h-3 w-3/5" tone="soft" />
          <Skeleton className="h-2.5 w-36" tone="soft" />
        </div>
      ))}
    </div>
  )
}

function SidebarSkeleton() {
  return (
    <aside className={`w-full lg:w-72 shrink-0 ${PANEL} overflow-hidden`}>
      <div className="p-5 border-b border-slate-100 flex items-center gap-3">
        <SkeletonCircle className="w-12 h-12" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-40" tone="soft" />
        </div>
      </div>
      <div className="p-2 space-y-1">
        {["w-24", "w-28", "w-20", "w-24", "w-32", "w-28", "w-24"].map((w, i) => (
          <div key={i} className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Skeleton className="w-4 h-4 rounded" />
              <Skeleton className={`h-3.5 ${w}`} />
            </div>
            {i > 0 && i < 4 ? <Skeleton className="h-5 w-7 rounded-full" tone="soft" /> : null}
          </div>
        ))}
        <div className="pt-2 mt-2 border-t border-slate-100 px-4 py-3 flex items-center gap-3">
          <Skeleton className="w-4 h-4 rounded" />
          <Skeleton className="h-3.5 w-16" />
        </div>
      </div>
    </aside>
  )
}

function IntroCardSkeleton() {
  return (
    <div className={`${PANEL} p-6 sm:p-7`}>
      <Skeleton className="h-6 sm:h-7 w-56 sm:w-72" />
      <SkeletonText lines={2} widths={["w-full max-w-2xl", "w-2/3 max-w-lg"]} lineClassName="h-3.5" className="mt-3" />
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <IntroCardSkeleton />
      <StatCardsSkeleton withHint={false} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <Skeleton className="w-8 h-8 rounded-lg" />
              <Skeleton className="w-3.5 h-3.5 rounded" tone="soft" />
            </div>
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-2.5 w-full mt-1.5" tone="soft" />
          </div>
        ))}
      </div>
      <div className={`${PANEL} p-6`}>
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-5 w-20 rounded-full" tone="soft" />
                </div>
                <Skeleton className="h-3 w-32" tone="soft" />
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-14" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Tabel pesanan: tab filter status + baris 6 kolom (kartu baris di mobile). */
export function OrdersTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className={`${PANEL} p-6 sm:p-7 space-y-5`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Skeleton className="h-5 w-36" />
        <div className="flex flex-wrap gap-1.5">
          {["w-16", "w-24", "w-20", "w-20", "w-16"].map((w, i) => (
            <Skeleton key={i} className={`h-8 ${w} rounded-lg`} />
          ))}
        </div>
      </div>
      <div>
        <div className="hidden sm:grid grid-cols-6 gap-3 py-3 border-b border-slate-200">
          {["w-16", "w-16", "w-12", "w-20", "w-12"].map((w, i) => (
            <Skeleton key={i} className={`h-2.5 ${w}`} tone="soft" />
          ))}
          <Skeleton className="h-2.5 w-10 justify-self-end" tone="soft" />
        </div>
        <div className="divide-y divide-slate-100">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="py-3.5 grid grid-cols-2 sm:grid-cols-6 gap-3 items-center">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-20 justify-self-end sm:justify-self-auto" tone="soft" />
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full justify-self-end sm:justify-self-auto" />
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-14 justify-self-end" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function PointsSkeleton() {
  return (
    <div className="space-y-6">
      <IntroCardSkeleton />
      <StatCardsSkeleton />
      <div className={`${PANEL} overflow-hidden`}>
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100">
          <Skeleton className="h-4 w-28" />
        </div>
        <PointsHistoryRowsSkeleton />
      </div>
    </div>
  )
}

function ReturnsSkeleton() {
  return (
    <div className="space-y-6">
      {[2, 2].map((rows, s) => (
        <div key={s} className={`${PANEL} p-6 sm:p-7 space-y-4`}>
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-3 w-72 max-w-full" tone="soft" />
          </div>
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-5 w-20 rounded-full" tone="soft" />
                </div>
                <Skeleton className="h-3 w-3/5" tone="soft" />
                <Skeleton className="h-2.5 w-2/5" tone="soft" />
              </div>
              <Skeleton className="h-10 w-full sm:w-36 rounded-lg" />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function AddressesSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-56" />
        <Skeleton className="h-9 w-32 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-3">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-5 w-16 rounded-full" tone="soft" />
            </div>
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-28 mt-1.5" tone="soft" />
            <SkeletonText lines={2} widths={["w-full", "w-3/4"]} lineClassName="h-3" className="mt-3" />
            <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100">
              <div className="flex gap-3">
                <Skeleton className="h-3 w-10" />
                <Skeleton className="h-3 w-12" />
              </div>
              <Skeleton className="h-3 w-24" tone="soft" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function FormSkeleton({ fields }: { fields: number }) {
  return (
    <div className={`${PANEL} p-6 sm:p-7 space-y-5`}>
      <Skeleton className="h-5 w-44" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-24" tone="soft" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        ))}
      </div>
      <Skeleton className="h-11 w-40 rounded-lg" />
    </div>
  )
}

const TAB_CONTENT: Record<AccountTab, () => React.ReactElement> = {
  dashboard: DashboardSkeleton,
  pesanan: () => <OrdersTableSkeleton />,
  poin: PointsSkeleton,
  retur: ReturnsSkeleton,
  alamat: AddressesSkeleton,
  profil: () => <FormSkeleton fields={4} />,
  password: () => <FormSkeleton fields={3} />,
}

/** Skeleton halaman akun lengkap: breadcrumb, sidebar profil + menu, dan konten tab aktif. */
export function AccountPageSkeleton({ tab = "dashboard" }: { tab?: AccountTab }) {
  const Content = TAB_CONTENT[tab]
  return (
    <SkeletonRegion label="Memuat data akun" className="block bg-[#F8FAFC] min-h-[calc(100vh-140px)] py-6 sm:py-8">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="hidden sm:flex items-center gap-2 mb-6">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <SidebarSkeleton />
          <div className="flex-1 min-w-0 w-full">
            <Content />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  )
}

import type { Metadata } from "next"
import { Suspense } from "react"
import { CatalogClient } from "@/components/catalog/CatalogClient"

export const metadata: Metadata = {
  title: "Katalog Produk Medis Resmi | Interdispo Store",
  description:
    "Jelajahi katalog lengkap Perlengkapan Medis dan alat kesehatan resmi izin edar AKD/AKL Kemenkes RI langsung dari Interdispo.",
}

function CatalogSkeleton() {
  return (
    <div className="bg-[#F8FAFC] min-h-screen">
      <div className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="h-4 w-40 bg-slate-200 rounded mb-3" />
          <div className="h-8 w-72 bg-slate-200 rounded mb-2" />
          <div className="h-4 w-96 max-w-full bg-slate-200 rounded" />
        </div>
      </div>
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="hidden lg:block w-72 shrink-0 space-y-4">
            <div className="h-64 bg-white border border-slate-200 rounded-xl" />
            <div className="h-40 bg-white border border-slate-200 rounded-xl" />
          </div>
          <div className="flex-1 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 bg-white border border-slate-200 rounded-xl p-3 space-y-3"
              >
                <div className="aspect-square bg-slate-100 rounded-lg" />
                <div className="h-4 w-3/4 bg-slate-100 rounded" />
                <div className="h-5 w-1/2 bg-slate-100 rounded" />
                <div className="h-10 w-full bg-slate-100 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function KatalogPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogClient />
    </Suspense>
  )
}

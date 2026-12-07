/**
 * @fileoverview Halaman Lokasi Toko Resmi & Gudang Pusat Interdispo (`/lokasi-toko`).
 * Seluruh konten dikelola dari Admin CMS (`/app/cms/store-location`):
 * Seksi 1 Header, Komponen 2A Gudang Pusat, Komponen 2B Layanan Pelanggan
 * (sumber tunggal kontak WhatsApp/jam operasional), dan Seksi 3 Jaminan Keaslian.
 */

import { cache } from "react"
import type { Metadata } from "next"
import { MapPin } from "lucide-react"
import { CustomerServiceCard } from "@/components/location/CustomerServiceCard"
import { TrustGuaranteesGrid } from "@/components/location/TrustGuaranteesGrid"
import { WarehouseCenterCard } from "@/components/location/WarehouseCenterCard"
import { storefrontServerApi } from "@/lib/api/server"

export const dynamic = "force-dynamic"

const getStoreLocation = cache(() => storefrontServerApi.getStoreLocation())

/** SEO memakai judul & deskripsi Seksi 1 Header dari CMS Lokasi Toko. */
export async function generateMetadata(): Promise<Metadata> {
  const { header } = await getStoreLocation()
  return {
    title: header.title,
    description: header.description || undefined,
  }
}

export default async function LokasiTokoPage() {
  const data = await getStoreLocation()

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      <section className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="max-w-3xl">
            {data.header.badge ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#014EA2] mb-3">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {data.header.badge}
              </span>
            ) : null}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#01244D] tracking-tight">{data.header.title}</h1>
            {data.header.description ? (
              <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">{data.header.description}</p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <WarehouseCenterCard data={data.warehouseCard} />
          <CustomerServiceCard data={data.csCard} />
        </section>
        <TrustGuaranteesGrid data={data.guaranteesSection} />
      </div>
    </div>
  )
}

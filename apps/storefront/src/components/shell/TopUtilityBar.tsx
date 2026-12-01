import Link from "next/link"
import { ShieldCheck, Truck, Clock, MapPin, PackageSearch } from "lucide-react"

export function TopUtilityBar() {
  return (
    <div className="bg-brand-navy text-white text-xs border-b border-white/10">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-white">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-teal shrink-0" aria-hidden="true" />
            <span>100% Produk Medis Resmi AKD/AKL Kemenkes RI</span>
          </span>
          <span className="hidden md:inline-flex items-center gap-1.5 text-slate-200">
            <Truck className="w-3.5 h-3.5 text-brand-sky shrink-0" aria-hidden="true" />
            <span>Gratis Ongkir Min. Rp 250.000 &bull; Kirim Hari Sama</span>
          </span>
          <span className="hidden lg:inline-flex items-center gap-1.5 text-slate-200">
            <Clock className="w-3.5 h-3.5 text-brand-teal shrink-0" aria-hidden="true" />
            <span>Layanan CS 08.00–21.00 WIB</span>
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-4 text-slate-200">
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold text-white">
            <span className="w-2 h-2 rounded-full bg-[#05B2B0] animate-pulse" />
            Kirim Instan Gojek / Grab Ready
          </span>
        </div>
      </div>
    </div>
  )
}

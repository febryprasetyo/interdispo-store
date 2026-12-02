import Link from "next/link"
import { ArrowRight, Building2, MapPin, Truck } from "lucide-react"
import type { StoreLocationConfig } from "@/lib/api/types"
import { isSafeHref } from "@/lib/cms/icon-map"

/** Komponen 2A: Gudang Pusat card (lg:col-span-7). */
export function WarehouseCenterCard({ data }: { data: StoreLocationConfig["warehouseCard"] }) {
  return (
    <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl bg-[#EEF5FC] text-[#014EA2] flex items-center justify-center shrink-0">
          <Building2 className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#01244D]">{data.title}</h2>
          {data.subtitle ? <p className="text-xs font-semibold text-[#048987] mt-0.5">{data.subtitle}</p> : null}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3 text-sm">
        <div className="flex items-start gap-2.5">
          <MapPin className="w-4 h-4 text-[#014EA2] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold text-[#01244D]">{data.locationName}</p>
            <p className="text-slate-600 mt-0.5 leading-relaxed">{data.address}</p>
          </div>
        </div>

        {data.sameDayRules.length > 0 ? (
          <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200">
            <Truck className="w-4 h-4 text-[#048987] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-[#01244D]">{data.sameDayHeading}</p>
              <ul className="text-slate-600 mt-1 space-y-1 text-xs sm:text-sm">
                {data.sameDayRules.map((rule) => (
                  <li key={rule.id}>
                    &bull; <strong>{rule.courierLabel}</strong> {rule.prefixText}{" "}
                    <span className="font-mono tabular-nums font-semibold text-[#01244D]">{rule.cutoffTime}</span>{" "}
                    {rule.suffixText}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {isSafeHref(data.primaryCta.href) ? (
          <Link
            href={data.primaryCta.href}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#014EA2] text-white text-sm font-bold hover:bg-[#01244D] transition-colors"
          >
            <span>{data.primaryCta.label}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        ) : null}
        {isSafeHref(data.secondaryCta.href) ? (
          <Link
            href={data.secondaryCta.href}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-bold text-[#01244D] hover:bg-slate-50 transition-colors"
          >
            <span>{data.secondaryCta.label}</span>
          </Link>
        ) : null}
      </div>
    </div>
  )
}

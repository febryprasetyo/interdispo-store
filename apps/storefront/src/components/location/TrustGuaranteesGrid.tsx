import { ShieldCheck } from "lucide-react"
import type { StoreLocationConfig } from "@/lib/api/types"
import { resolveCmsIcon } from "@/lib/cms/icon-map"

/** Seksi 3: Jaminan Keaslian Produk Kemenkes RI (responsive 4-card grid). */
export function TrustGuaranteesGrid({ data }: { data: StoreLocationConfig["guaranteesSection"] }) {
  const items = [...data.items].sort((a, b) => a.sortOrder - b.sortOrder)
  if (items.length === 0) return null
  return (
    <section aria-labelledby="guarantees-heading">
      <div className="mb-5">
        <h2 id="guarantees-heading" className="text-xl font-bold text-[#01244D]">
          {data.heading}
        </h2>
        {data.subheading ? <p className="text-sm text-slate-600 mt-1">{data.subheading}</p> : null}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((item) => {
          const Icon = resolveCmsIcon(item.iconName, ShieldCheck)
          return (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-[#EEF5FC] text-[#014EA2] flex items-center justify-center">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-bold text-[#01244D]">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

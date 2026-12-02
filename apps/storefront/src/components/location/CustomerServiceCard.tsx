import { Clock, Mail, MessageCircle, Phone } from "lucide-react"
import type { StoreLocationConfig } from "@/lib/api/types"
import { buildWhatsAppHref } from "@/lib/whatsapp"

/** Komponen 2B: Customer Service & Operating Hours card (lg:col-span-5). */
export function CustomerServiceCard({ data }: { data: StoreLocationConfig["csCard"] }) {
  return (
    <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-6">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#01244D]">{data.title}</h2>
            {data.subtitle ? <p className="text-xs text-slate-600 mt-0.5">{data.subtitle}</p> : null}
          </div>
        </div>

        {data.schedules.length > 0 ? (
          <div className="border border-slate-200 rounded-xl overflow-hidden text-sm">
            {data.schedules.map((row, index) => (
              <div
                key={row.id}
                className={`flex items-center justify-between px-4 py-3 ${
                  row.isClosed ? "bg-slate-50" : index % 2 === 0 ? "bg-[#F8FAFC]" : "bg-white"
                } ${index < data.schedules.length - 1 ? "border-b border-slate-200" : ""}`}
              >
                <span className={`font-semibold ${row.isClosed ? "text-slate-500" : "text-slate-700"}`}>{row.dayLabel}</span>
                <span className={row.isClosed ? "font-semibold text-[#DD0E1A]" : "font-mono tabular-nums font-bold text-[#01244D]"}>
                  {row.hoursLabel}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="space-y-2.5 text-sm">
          <div className="flex items-center gap-2.5 text-slate-700">
            <Phone className="w-4 h-4 text-[#014EA2] shrink-0" aria-hidden="true" />
            <span>
              WhatsApp CS Resmi: <strong className="font-mono tabular-nums text-[#01244D]">{data.whatsappDisplay}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-700">
            <Mail className="w-4 h-4 text-[#014EA2] shrink-0" aria-hidden="true" />
            <span>
              Email Layanan:{" "}
              <a href={`mailto:${data.email}`} className="font-bold text-[#01244D] hover:underline">
                {data.email}
              </a>
            </span>
          </div>
        </div>
      </div>

      <a
        href={buildWhatsAppHref(data.whatsappNumber, data.whatsappPrefillMessage)}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] text-white text-sm font-bold hover:bg-[#15803D] transition-colors"
      >
        <MessageCircle className="w-5 h-5" aria-hidden="true" />
        <span>{data.ctaLabel}</span>
      </a>
    </div>
  )
}

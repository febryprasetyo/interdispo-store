import { JsonLd } from "@/components/seo/JsonLd"
import type { StoreLocationConfig } from "@/lib/api/types"
import { faqJsonLd } from "@/lib/seo/jsonld/content"

/** Tanya Jawab toko (CMS Lokasi Toko). Tanpa item atau tanpa `faqSection` (backend lama) tidak merender apa pun. */
export function StoreFaq({ data }: { data?: StoreLocationConfig["faqSection"] }) {
  const items = data?.items ?? []
  if (items.length === 0) return null
  return (
    <section aria-labelledby="store-faq-heading">
      <JsonLd data={faqJsonLd(items)} />
      <h2 id="store-faq-heading" className="text-xl font-bold text-[#01244D] mb-5">
        {data?.heading || "Pertanyaan Umum"}
      </h2>
      <div className="space-y-3">
        {items.map((item) => (
          <details key={item.id} className="group bg-white border border-slate-200 rounded-xl px-5 py-4">
            <summary className="cursor-pointer list-none text-sm font-bold text-[#01244D] flex items-center justify-between gap-3">
              {item.question}
              <span aria-hidden="true" className="text-slate-400 transition-transform group-open:rotate-180">
                &#9662;
              </span>
            </summary>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

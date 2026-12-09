import type { StoreLocationConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard } from "../../ui"
import { CmsAddButton, CmsItemCard, CmsItemToolbar, CmsTextField, generateCmsId } from "../shared"

type Faq = StoreLocationConfig["faqSection"]

interface Props {
  value: StoreLocationConfig
  disabled: boolean
  onChange: (updater: (cur: StoreLocationConfig) => StoreLocationConfig) => void
}

const MAX_ITEMS = 15

function reorder<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items
  const next = [...items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/** Seksi 4: Tanya Jawab toko (tampil di /lokasi-toko + data terstruktur FAQPage). */
export function FaqSectionEditor({ value, disabled, onChange }: Props) {
  const faq: Faq = value.faqSection ?? { heading: "Pertanyaan Umum", items: [] }
  const set = (patch: Partial<Faq>) => onChange((c) => ({ ...c, faqSection: { ...(c.faqSection ?? faq), ...patch } }))
  const patchItem = (index: number, patch: Partial<Faq["items"][number]>) =>
    set({ items: faq.items.map((it, i) => (i === index ? { ...it, ...patch } : it)) })

  return (
    <SectionCard number={4} title="Pertanyaan Umum (FAQ)" subtitle="Tanya jawab di bagian bawah /lokasi-toko. Kosongkan untuk menyembunyikan bagian ini.">
      <div className="flex flex-col gap-3">
        <CmsTextField label="Judul Bagian" value={faq.heading} maxLength={120} disabled={disabled} onChange={(v) => set({ heading: v })} />
        {faq.items.map((item, index) => (
          <CmsItemCard key={item.id} title={`Pertanyaan ${index + 1}${item.question ? `: ${item.question}` : ""}`}>
            <CmsItemToolbar
              index={index}
              total={faq.items.length}
              disabled={disabled}
              onMove={(from, to) => set({ items: reorder(faq.items, from, to) })}
              onRemove={() => set({ items: faq.items.filter((_, i) => i !== index) })}
            />
            <CmsTextField label="Pertanyaan" placeholder="Tulis pertanyaan" value={item.question} maxLength={200} disabled={disabled} onChange={(v) => patchItem(index, { question: v })} />
            <CmsTextField label="Jawaban" placeholder="Tulis jawaban singkat dan jelas." multiline rows={4} value={item.answer} maxLength={1000} disabled={disabled} onChange={(v) => patchItem(index, { answer: v })} />
          </CmsItemCard>
        ))}
        <CmsAddButton
          label="Tambah Pertanyaan"
          disabled={disabled || faq.items.length >= MAX_ITEMS}
          onClick={() => set({ items: [...faq.items, { id: generateCmsId("faq"), question: "", answer: "" }] })}
        />
      </div>
    </SectionCard>
  )
}

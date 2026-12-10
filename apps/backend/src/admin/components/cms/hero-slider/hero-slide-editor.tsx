import type { HeroSlideConfigItem, HeroSliderConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard } from "../../ui"
import {
  CmsImageField,
  CmsListEditor,
  CmsTextField,
  generateCmsId,
  moveItem,
  resequence,
} from "../shared"
import { heroSlideSummary } from "./hero-slider-summary"

interface HeroSlideEditorProps {
  value: HeroSliderConfig
  disabled: boolean
  /** Row positions with server validation issues (from `itemIndexesWithIssues(issues, "slides")`). */
  errorIndexes?: number[]
  onChange: (updater: (cur: HeroSliderConfig) => HeroSliderConfig) => void
  activeIndex: number
  onSelect: (index: number) => void
}

const MAX_SLIDES = 8

function newSlide(sortOrder: number): HeroSlideConfigItem {
  return {
    id: generateCmsId("slide"),
    bgColor: "#EEF5FC",
    dark: false,
    pill: "",
    title: `Banner Promo ${sortOrder}`,
    desc: "",
    cta1Label: "",
    cta1Href: "/katalog",
    cta2Label: "",
    cta2Href: "",
    imgSrc: "",
    imgAlt: "Banner Promo Interdispo",
    isActive: false,
    sortOrder,
  }
}

export function HeroSlideEditor({ value, disabled, errorIndexes, onChange, activeIndex, onSelect }: HeroSlideEditorProps) {
  const patchSlide = (index: number, patch: Partial<HeroSlideConfigItem>) =>
    onChange((cur) => ({ ...cur, slides: cur.slides.map((s, i) => (i === index ? { ...s, ...patch } : s)) }))

  return (
    <>
      <SectionCard number={1} title="Pengaturan Slider" subtitle="Durasi pergantian otomatis antar slide banner.">
        <CmsTextField
          label="Jeda Pergantian Slide (detik)"
          type="number"
          value={String(Math.round(value.autoplayMs / 100) / 10)}
          disabled={disabled}
          hint="Antara 2 sampai 30 detik."
          onChange={(v) => {
            const seconds = Math.min(Math.max(Number(v) || 2, 2), 30)
            onChange((cur) => ({ ...cur, autoplayMs: Math.round(seconds * 1000) }))
          }}
        />
      </SectionCard>

      <SectionCard
        number={2}
        title="Daftar Banner Utama"
        subtitle={`${value.slides.filter((s) => s.isActive).length} dari ${value.slides.length} slide aktif. Maksimal 8 slide. Gunakan desain rasio tepat 2:1 (1600 × 800 px) agar tampil penuh tanpa terpotong.`}
      >
        <CmsListEditor<HeroSlideConfigItem>
          items={value.slides}
          getKey={(slide) => slide.id}
          disabled={disabled}
          maxItems={MAX_SLIDES}
          addLabel="Tambah Slide"
          errorIndexes={errorIndexes}
          summarize={(slide) => {
            const s = heroSlideSummary(slide)
            return {
              title: s.title,
              subtitle: s.subtitle,
              active: s.active,
              leading: s.imageUrl ? (
                <img src={s.imageUrl} alt={slide.imgAlt} className="h-5 w-10 rounded-sm object-cover" />
              ) : (
                <span
                  aria-hidden="true"
                  className="block h-5 w-10 rounded-sm border border-[var(--id-border)] bg-[var(--id-surface-muted)]"
                />
              ),
            }
          }}
          onToggleActive={(index, next) => patchSlide(index, { isActive: next })}
          onMove={(from, to) => {
            onChange((cur) => ({ ...cur, slides: moveItem(cur.slides, from, to) }))
            onSelect(to)
          }}
          onRemove={
            value.slides.length > 1
              ? (index) => {
                  onChange((cur) => ({ ...cur, slides: resequence(cur.slides.filter((_, i) => i !== index)) }))
                  onSelect(0)
                }
              : undefined
          }
          onAdd={() => {
            const created = newSlide(value.slides.length + 1)
            onChange((cur) => ({ ...cur, slides: [...cur.slides, { ...created, sortOrder: cur.slides.length + 1 }] }))
            onSelect(value.slides.length)
            return created
          }}
          renderEditor={(slide, index) => (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <CmsImageField
                  label="Gambar Banner Penuh (Rasio 2:1)"
                  value={slide.imgSrc}
                  sizeGuide="1600 x 800 px (rasio tepat 2:1, minimal 1200 x 600 px)"
                  aspectRatio="2 / 1"
                  disabled={disabled}
                  onChange={(v) => patchSlide(index, { imgSrc: v })}
                />
              </div>
              <CmsTextField
                label="Nama Slide (Internal & SEO)"
                value={slide.title}
                maxLength={140}
                disabled={disabled}
                hint="Tidak ditampilkan di atas gambar; dipakai untuk label admin & aksesibilitas."
                onChange={(v) => patchSlide(index, { title: v })}
              />
              <CmsTextField
                label="Tautan Klik Banner (opsional)"
                href
                optional
                mono
                value={slide.cta1Href}
                disabled={disabled}
                hint="Kosongkan jika banner hanya informasi (tidak dapat diklik)."
                onChange={(v) => patchSlide(index, { cta1Href: v })}
              />
              <div className="md:col-span-2">
                <CmsTextField
                  label="Teks Alternatif Gambar (Alt Text)"
                  value={slide.imgAlt}
                  maxLength={160}
                  disabled={disabled}
                  hint="Deskripsi singkat isi banner untuk SEO dan pembaca layar."
                  onChange={(v) => patchSlide(index, { imgAlt: v })}
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: activeIndex === index ? "var(--id-primary)" : "var(--id-surface)",
                    color: activeIndex === index ? "var(--id-on-primary)" : "var(--id-text)",
                    border: "1px solid var(--id-border)",
                  }}
                >
                  Pratinjau
                </button>
              </div>
            </div>
          )}
        />
      </SectionCard>
    </>
  )
}

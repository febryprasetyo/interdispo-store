import type { HeroSlideConfigItem, HeroSliderConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard } from "../../ui"
import {
  CmsImageField,
  CmsListEditor,
  CmsRowThumb,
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
    imgMobileSrc: "",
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
        subtitle={`${value.slides.filter((s) => s.isActive).length} dari ${value.slides.length} slide aktif. Maksimal 8 slide. Desktop rasio 4:1 (2944 × 736 px) dan mobile rasio 2:1 (1200 × 600 px). Letakkan teks & tombol di area tengah agar aman dari panah dan indikator slide.`}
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
              leading: <CmsRowThumb variant="wide" src={s.imageUrl} alt={slide.imgAlt} />,
            }
          }}
          onToggleActive={(index, next) => patchSlide(index, { isActive: next })}
          onMove={(from, to) => {
            onChange((cur) => ({ ...cur, slides: moveItem(cur.slides, from, to) }))
            onSelect(to)
          }}
          onExpand={onSelect}
          onRemove={
            value.slides.length > 1
              ? (index) => {
                  onChange((cur) => ({ ...cur, slides: resequence(cur.slides.filter((_, i) => i !== index)) }))
                  const next = index < activeIndex ? activeIndex - 1 : activeIndex
                  onSelect(Math.min(next, value.slides.length - 2))
                }
              : undefined
          }
          onAdd={() => {
            const created = newSlide(value.slides.length + 1)
            onChange((cur) => ({ ...cur, slides: [...cur.slides, { ...created, sortOrder: cur.slides.length + 1 }] }))
            return created
          }}
          renderEditor={(slide, index) => (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <CmsImageField
                  label="Gambar Banner Desktop (Rasio 4:1)"
                  value={slide.imgSrc}
                  sizeGuide="2944 x 736 px (rasio tepat 4:1, minimal 1920 x 480 px). Tampil di tablet & desktop."
                  aspectRatio="4 / 1"
                  disabled={disabled}
                  onChange={(v) => patchSlide(index, { imgSrc: v })}
                />
              </div>
              <div className="md:col-span-2">
                <CmsImageField
                  label="Gambar Banner Mobile (Rasio 2:1, opsional)"
                  value={slide.imgMobileSrc ?? ""}
                  sizeGuide="1200 x 600 px (rasio tepat 2:1). Kosongkan untuk memakai gambar desktop di HP."
                  aspectRatio="2 / 1"
                  disabled={disabled}
                  onChange={(v) => patchSlide(index, { imgMobileSrc: v })}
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
            </div>
          )}
        />
      </SectionCard>
    </>
  )
}

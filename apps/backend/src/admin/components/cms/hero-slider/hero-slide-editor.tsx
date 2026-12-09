import type { HeroSlideConfigItem, HeroSliderConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsAddButton,
  CmsImageField,
  CmsItemCard,
  CmsItemToolbar,
  CmsStatusPill,
  CmsTextField,
  generateCmsId,
  moveItem,
  resequence,
} from "../shared"

interface HeroSlideEditorProps {
  value: HeroSliderConfig
  disabled: boolean
  onChange: (updater: (cur: HeroSliderConfig) => HeroSliderConfig) => void
  activeIndex: number
  onSelect: (index: number) => void
}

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

export function HeroSlideEditor({ value, disabled, onChange, activeIndex, onSelect }: HeroSlideEditorProps) {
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
        <div className="flex flex-col gap-4">
          {value.slides.map((slide, index) => (
            <CmsItemCard
              key={slide.id}
              title={`Slide ${index + 1}: ${slide.title || "Tanpa nama"}`}
              badge={<CmsStatusPill active={slide.isActive} />}
            >
              <CmsItemToolbar
                index={index}
                total={value.slides.length}
                disabled={disabled}
                onMove={(from, to) => {
                  onChange((cur) => ({ ...cur, slides: moveItem(cur.slides, from, to) }))
                  onSelect(to)
                }}
                onRemove={
                  value.slides.length > 1
                    ? () => {
                        onChange((cur) => ({ ...cur, slides: resequence(cur.slides.filter((_, i) => i !== index)) }))
                        onSelect(0)
                      }
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  className="px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: activeIndex === index ? "var(--id-primary)" : "var(--id-surface)",
                    color: activeIndex === index ? "var(--id-on-primary)" : "var(--id-text)",
                    border: "1px solid var(--id-border)",
                  }}
                >
                  Pratinjau
                </button>
              </CmsItemToolbar>

              <ToggleSwitch
                label="Tampilkan slide di beranda"
                checked={slide.isActive}
                disabled={disabled}
                onChange={(next) => patchSlide(index, { isActive: next })}
              />

              <CmsImageField
                label="Gambar Banner Penuh (Rasio 2:1)"
                value={slide.imgSrc}
                sizeGuide="1600 x 800 px (rasio tepat 2:1, minimal 1200 x 600 px)"
                aspectRatio="2 / 1"
                disabled={disabled}
                onChange={(v) => patchSlide(index, { imgSrc: v })}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
              </div>

              <CmsTextField
                label="Teks Alternatif Gambar (Alt Text)"
                value={slide.imgAlt}
                maxLength={160}
                disabled={disabled}
                hint="Deskripsi singkat isi banner untuk SEO dan pembaca layar."
                onChange={(v) => patchSlide(index, { imgAlt: v })}
              />
            </CmsItemCard>
          ))}

          <CmsAddButton
            label="Tambah Slide"
            disabled={disabled || value.slides.length >= 8}
            onClick={() => {
              onChange((cur) => ({ ...cur, slides: [...cur.slides, newSlide(cur.slides.length + 1)] }))
              onSelect(value.slides.length)
            }}
          />
        </div>
      </SectionCard>
    </>
  )
}

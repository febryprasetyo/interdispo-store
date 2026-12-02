import type { HeroSlideConfigItem, HeroSliderConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard, ToggleSwitch } from "../../ui"
import {
  BRAND_COLOR_PRESETS,
  CmsAddButton,
  CmsColorField,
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
    bgColor: "#014EA2",
    dark: true,
    pill: "PROMO TERBARU",
    title: "Judul Banner Baru",
    desc: "Deskripsi singkat penawaran atau informasi produk medis.",
    cta1Label: "Belanja Sekarang →",
    cta1Href: "/katalog",
    cta2Label: "",
    cta2Href: "",
    imgSrc: "/images/hero-main.jpg",
    imgAlt: "Banner Interdispo",
    isActive: false,
    sortOrder,
  }
}

export function HeroSlideEditor({ value, disabled, onChange, activeIndex, onSelect }: HeroSlideEditorProps) {
  const patchSlide = (index: number, patch: Partial<HeroSlideConfigItem>) =>
    onChange((cur) => ({ ...cur, slides: cur.slides.map((s, i) => (i === index ? { ...s, ...patch } : s)) }))

  return (
    <>
      <SectionCard number={1} title="Pengaturan Slider" subtitle="Durasi pergantian otomatis antar slide.">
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

      <SectionCard number={2} title="Daftar Slide" subtitle={`${value.slides.filter((s) => s.isActive).length} dari ${value.slides.length} slide aktif. Maksimal 8 slide.`}>
        <div className="flex flex-col gap-4">
          {value.slides.map((slide, index) => (
            <CmsItemCard
              key={slide.id}
              title={`Slide ${index + 1}: ${slide.title || "Tanpa judul"}`}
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <CmsTextField label="Teks Label" value={slide.pill} maxLength={80} disabled={disabled} onChange={(v) => patchSlide(index, { pill: v })} />
                <CmsTextField label="Judul Utama" value={slide.title} maxLength={140} disabled={disabled} onChange={(v) => patchSlide(index, { title: v })} />
                <CmsTextField
                  label="Deskripsi"
                  multiline
                  className="md:col-span-2"
                  value={slide.desc}
                  maxLength={300}
                  disabled={disabled}
                  onChange={(v) => patchSlide(index, { desc: v })}
                />
                <CmsTextField label="Teks Tombol Utama" value={slide.cta1Label} maxLength={40} disabled={disabled} onChange={(v) => patchSlide(index, { cta1Label: v })} />
                <CmsTextField label="Tautan Tombol Utama" href mono value={slide.cta1Href} disabled={disabled} onChange={(v) => patchSlide(index, { cta1Href: v })} />
                <CmsTextField label="Teks Tombol Kedua (opsional)" value={slide.cta2Label} maxLength={40} disabled={disabled} onChange={(v) => patchSlide(index, { cta2Label: v })} />
                <CmsTextField
                  label="Tautan Tombol Kedua (opsional)"
                  href
                  optional
                  mono
                  value={slide.cta2Href}
                  disabled={disabled}
                  onChange={(v) => patchSlide(index, { cta2Href: v })}
                />
              </div>
              <CmsColorField
                label="Warna Latar"
                value={slide.bgColor}
                presets={BRAND_COLOR_PRESETS}
                disabled={disabled}
                onChange={(v) => patchSlide(index, { bgColor: v, dark: v.toUpperCase() !== "#EEF5FC" ? slide.dark : false })}
              />
              <ToggleSwitch
                label="Teks terang (latar gelap)"
                description="Aktifkan untuk latar biru/teal/navy, matikan untuk latar terang."
                checked={slide.dark}
                disabled={disabled}
                onChange={(next) => patchSlide(index, { dark: next })}
              />
              <CmsImageField
                label="Gambar Slide"
                value={slide.imgSrc}
                sizeGuide="1200 x 680 px"
                aspectRatio="1200 / 680"
                disabled={disabled}
                onChange={(v) => patchSlide(index, { imgSrc: v })}
              />
              <CmsTextField label="Teks Alternatif Gambar" value={slide.imgAlt} maxLength={160} disabled={disabled} onChange={(v) => patchSlide(index, { imgAlt: v })} />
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

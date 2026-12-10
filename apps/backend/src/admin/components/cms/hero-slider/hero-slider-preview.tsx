import { useState } from "react"
import type { HeroSliderConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }

interface HeroSliderPreviewProps {
  value: HeroSliderConfig
  activeIndex: number
  onSelect: (index: number) => void
}

/** Mirrors storefront full-banner HeroSlider: 4:1 desktop frame + 2:1 mobile frame. */
export function HeroSliderPreview({ value, activeIndex, onSelect }: HeroSliderPreviewProps) {
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({})
  const slide = value.slides[activeIndex] ?? value.slides[0]
  if (!slide) return null

  const showFallback = !slide.imgSrc || brokenIds[slide.id]
  const mobileSrc = slide.imgMobileSrc?.trim() || slide.imgSrc
  const mobileKey = `${slide.id}:m`

  return (
    <div className="flex flex-col gap-3">
      <div
        className="relative w-full rounded-2xl overflow-hidden"
        style={{
          aspectRatio: "4 / 1",
          backgroundColor: "var(--id-surface-subtle)",
          border: "1px solid var(--id-border)",
          opacity: slide.isActive ? 1 : 0.55,
        }}
      >
        {showFallback ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1 px-4 text-center">
            <span className="text-xs font-bold" style={{ color: "var(--id-text)" }}>
              {slide.title || "Belum ada gambar banner"}
            </span>
            <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
              Unggah gambar 2944 &times; 736 px (rasio 4:1)
            </span>
          </div>
        ) : (
          <img
            src={slide.imgSrc}
            alt={slide.imgAlt || slide.title}
            className="w-full h-full object-cover block"
            onError={() => setBrokenIds((prev) => ({ ...prev, [slide.id]: true }))}
          />
        )}

        {value.slides.length > 1 ? (
          <div
            className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-full"
            style={{ backgroundColor: "rgba(0, 0, 0, 0.35)" }}
          >
            {value.slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => onSelect(i)}
                className="h-1.5 rounded-full cursor-pointer"
                style={{
                  width: i === activeIndex ? 18 : 6,
                  backgroundColor: i === activeIndex ? "#ffffff" : "rgba(255,255,255,0.55)",
                  opacity: s.isActive ? 1 : 0.45,
                }}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex items-end gap-3">
        <div
          className="relative w-40 shrink-0 rounded-lg overflow-hidden"
          style={{
            aspectRatio: slide.imgMobileSrc?.trim() ? "2 / 1" : "4 / 1",
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
            opacity: slide.isActive ? 1 : 0.55,
          }}
        >
          {mobileSrc && !brokenIds[mobileKey] ? (
            <img
              src={mobileSrc}
              alt=""
              className="w-full h-full object-cover block"
              onError={() => setBrokenIds((prev) => ({ ...prev, [mobileKey]: true }))}
            />
          ) : null}
        </div>
        <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
          {slide.imgMobileSrc?.trim()
            ? "Pratinjau mobile (2:1)."
            : "Belum ada gambar mobile: HP menampilkan gambar desktop utuh pada rasio 4:1 (teks jadi kecil)."}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: "var(--id-text-muted)" }}>
        <span>Desktop 4:1 &middot; Mobile 2:1</span>
        <span className="truncate font-mono">{slide.cta1Href?.trim() || "Tanpa tautan klik"}</span>
      </div>

      {!slide.isActive ? (
        <p className="text-[11px] text-center" style={{ color: "var(--id-text-muted)" }}>
          Slide ini nonaktif dan tidak tampil di storefront.
        </p>
      ) : null}
    </div>
  )
}

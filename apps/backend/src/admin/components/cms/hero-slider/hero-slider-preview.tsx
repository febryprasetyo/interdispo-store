import type { HeroSliderConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }

interface HeroSliderPreviewProps {
  value: HeroSliderConfig
  activeIndex: number
  onSelect: (index: number) => void
}

/** Mirrors storefront HeroSlider proportions, contrast, and optional secondary CTA. */
export function HeroSliderPreview({ value, activeIndex, onSelect }: HeroSliderPreviewProps) {
  const slide = value.slides[activeIndex] ?? value.slides[0]
  if (!slide) return null
  const textColor = slide.dark ? "#ffffff" : "#01244D"
  const mutedColor = slide.dark ? "rgba(255,255,255,0.85)" : "#475569"
  const showCta2 = Boolean(slide.cta2Label.trim() && slide.cta2Href.trim())

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl overflow-hidden flex" style={{ backgroundColor: slide.bgColor, minHeight: 220, opacity: slide.isActive ? 1 : 0.55 }}>
        <div className="flex-1 p-5 flex flex-col justify-center gap-2 min-w-0">
          {slide.pill ? (
            <span
              className="self-start px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wide"
              style={{ backgroundColor: slide.dark ? "rgba(255,255,255,0.18)" : "#ffffff", color: slide.dark ? "#ffffff" : "#014EA2" }}
            >
              {slide.pill}
            </span>
          ) : null}
          <h3 className="text-base font-extrabold leading-snug" style={{ color: textColor }}>
            {slide.title}
          </h3>
          <p className="text-[11px] leading-relaxed line-clamp-3" style={{ color: mutedColor }}>
            {slide.desc}
          </p>
          <div className="flex flex-wrap gap-2 mt-1">
            <span
              className="px-3 py-1.5 rounded-lg text-[10px] font-bold"
              style={{ backgroundColor: slide.dark ? "#ffffff" : "#014EA2", color: slide.dark ? "#01244D" : "#ffffff" }}
            >
              {slide.cta1Label}
            </span>
            {showCta2 ? (
              <span className="px-3 py-1.5 rounded-lg text-[10px] font-bold" style={{ border: `1px solid ${textColor}`, color: textColor }}>
                {slide.cta2Label}
              </span>
            ) : null}
          </div>
        </div>
        <div className="w-[42%] shrink-0 hidden sm:block">
          <img src={slide.imgSrc} alt={slide.imgAlt} className="w-full h-full object-cover" />
        </div>
      </div>
      {value.slides.length > 1 ? (
        <div className="flex items-center justify-center gap-1.5">
          {value.slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Slide ${i + 1}`}
              onClick={() => onSelect(i)}
              className="h-1.5 rounded-full cursor-pointer"
              style={{
                width: i === activeIndex ? 20 : 8,
                backgroundColor: i === activeIndex ? "var(--id-primary)" : "var(--id-border)",
                opacity: s.isActive ? 1 : 0.4,
              }}
            />
          ))}
        </div>
      ) : null}
      {!slide.isActive ? (
        <p className="text-[11px] text-center" style={{ color: "var(--id-text-muted)" }}>
          Slide ini nonaktif dan tidak tampil di storefront.
        </p>
      ) : null}
    </div>
  )
}

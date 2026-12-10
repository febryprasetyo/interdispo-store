"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { HeroSlideData } from "@/lib/api/types"
import { useStoreName } from "@/context/StoreSettingsContext"

export interface HeroSliderProps {
  slides: HeroSlideData[]
  autoplayMs: number
}

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href)
}

export function HeroSlider({ slides, autoplayMs }: HeroSliderProps) {
  const storeName = useStoreName()
  const [curSlide, setCurSlide] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (isPaused || slides.length <= 1) return
    const timer = setInterval(() => {
      setCurSlide((prev) => (prev + 1) % slides.length)
    }, Math.max(autoplayMs, 2000))
    return () => clearInterval(timer)
  }, [isPaused, slides.length, autoplayMs])

  if (slides.length === 0) return null

  const activeIndex = curSlide % slides.length
  const slide = slides[activeIndex]
  const href = slide.cta1Href?.trim() || ""
  const altText = slide.imgAlt?.trim() || slide.title || `Banner ${storeName}`
  const mobileSrc = slide.imgMobileSrc?.trim() || ""
  // Desktop/tablet 4:1; mobile 2:1 only when a dedicated mobile banner exists,
  // otherwise the desktop banner is shown whole at 4:1 so no baked-in text is cropped.
  const frameRatio = mobileSrc ? "aspect-[2/1] md:aspect-[4/1]" : "aspect-[4/1]"

  function moveSlide(delta: number) {
    setCurSlide((prev) => (prev + delta + slides.length) % slides.length)
  }

  const bannerMedia = brokenImages[slide.id] || !slide.imgSrc ? (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-1 px-6 text-center"
      style={{ backgroundColor: slide.bgColor || "#EEF5FC" }}
    >
      <span
        className={`text-sm sm:text-base font-bold ${
          slide.dark ? "text-white" : "text-[#014EA2]"
        }`}
      >
        {slide.title || storeName}
      </span>
      <span
        className={`text-xs ${
          slide.dark ? "text-white/75" : "text-[#475569]"
        }`}
      >
        {storeName}
      </span>
    </div>
  ) : (
    <picture>
      {mobileSrc ? <source media="(max-width: 767px)" srcSet={mobileSrc} /> : null}
      <img
        src={slide.imgSrc}
        alt={altText}
        fetchPriority={activeIndex === 0 ? "high" : "auto"}
        decoding="async"
        draggable={false}
        className="w-full h-full object-cover block select-none"
        onError={() => setBrokenImages((prev) => ({ ...prev, [slide.id]: true }))}
      />
    </picture>
  )

  return (
    <section
      aria-roledescription="carousel"
      aria-label={`Banner Utama ${storeName}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative -mx-4 sm:mx-0"
    >
      <h1 className="sr-only">{slide.title || storeName}</h1>

      <div className={`relative w-full ${frameRatio} rounded-none sm:rounded-2xl overflow-hidden bg-[#EEF5FC] sm:shadow-sm`}>
        {href ? (
          isExternalHref(href) ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={altText}
              className="block w-full h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2] focus-visible:ring-inset"
            >
              {bannerMedia}
            </a>
          ) : (
            <Link
              href={href}
              aria-label={altText}
              className="block w-full h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2] focus-visible:ring-inset"
            >
              {bannerMedia}
            </Link>
          )
        ) : (
          bannerMedia
        )}

        {/* Left/Right Slider Arrows */}
        {slides.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => moveSlide(-1)}
              title="Slide sebelumnya"
              aria-label="Slide sebelumnya"
              className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/85 hover:bg-white text-[#0F172A] shadow-md backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => moveSlide(1)}
              title="Slide berikutnya"
              aria-label="Slide berikutnya"
              className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/85 hover:bg-white text-[#0F172A] shadow-md backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </button>
          </>
        ) : null}

        {/* Floating Slide Indicator Dots */}
        {slides.length > 1 ? (
          <div className="absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/35 backdrop-blur-xs">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurSlide(idx)}
                aria-label={`Pilih slide ${idx + 1}`}
                aria-current={idx === activeIndex ? "true" : "false"}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex ? "w-6 bg-white" : "w-2 bg-white/55 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}

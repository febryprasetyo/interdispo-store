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

  function moveSlide(delta: number) {
    setCurSlide((prev) => (prev + delta + slides.length) % slides.length)
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={`Sorotan Produk Medis ${storeName}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative"
    >
      <div
        className="relative rounded-2xl overflow-hidden transition-colors duration-300 min-h-[340px] flex items-center"
        style={{ backgroundColor: slide.bgColor }}
      >
        {/* Decorative flat geometric circles */}
        <div
          className={`pointer-events-none absolute -top-20 -right-16 w-80 h-80 rounded-full ${
            slide.dark ? "bg-white/10" : "bg-[#014EA2]/5"
          }`}
          aria-hidden="true"
        />
        <div
          className={`pointer-events-none absolute -top-10 -right-6 w-56 h-56 rounded-full ${
            slide.dark ? "bg-white/10" : "bg-[#014EA2]/5"
          }`}
          aria-hidden="true"
        />

        <div className="relative z-10 w-full grid grid-cols-1 md:grid-cols-12 gap-8 items-center px-8 sm:px-12 py-9">
          <div className="md:col-span-7 space-y-4">
            <span
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase ${
                slide.dark ? "bg-white/15 text-white" : "bg-[#014EA2]/10 text-[#014EA2]"
              }`}
            >
              {slide.pill}
            </span>

            <h1
              className={`text-2xl sm:text-3xl md:text-[34px] font-extrabold leading-tight ${
                slide.dark ? "text-white" : "text-[#0F172A]"
              }`}
            >
              {slide.title}
            </h1>

            <p
              className={`text-sm leading-relaxed max-w-xl ${
                slide.dark ? "text-white/85" : "text-[#475569]"
              }`}
            >
              {slide.desc}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={slide.cta1Href}
                className={`inline-flex items-center min-h-[44px] px-5 py-2.5 rounded-lg text-xs font-bold transition-colors ${
                  slide.dark
                    ? "bg-white text-[#014EA2] hover:bg-slate-100"
                    : "bg-[#014EA2] text-white hover:bg-[#01244D]"
                }`}
              >
                {slide.cta1Label}
              </Link>
              {slide.cta2Label && slide.cta2Href ? (
                <Link
                  href={slide.cta2Href}
                  className={`inline-flex items-center min-h-[44px] px-5 py-2.5 rounded-lg text-xs font-bold transition-colors ${
                    slide.dark
                      ? "bg-white/15 border border-white/30 text-white hover:bg-white/25"
                      : "bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-slate-50"
                  }`}
                >
                  {slide.cta2Label}
                </Link>
              ) : null}
            </div>

            {/* Slide Indicator Dots */}
            {slides.length > 1 ? (
            <div className="flex items-center gap-2 pt-3">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurSlide(idx)}
                  aria-label={`Pilih slide ${idx + 1}`}
                  aria-current={idx === activeIndex ? "true" : "false"}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === activeIndex
                      ? slide.dark
                        ? "w-7 bg-white"
                        : "w-7 bg-[#014EA2]"
                      : slide.dark
                      ? "w-2 bg-white/40"
                      : "w-2 bg-[#014EA2]/25"
                  }`}
                />
              ))}
            </div>
            ) : null}
          </div>

          <div className="md:col-span-5 flex justify-end">
            <div className="relative w-full max-w-[440px] h-[250px] rounded-xl overflow-hidden border-2 border-white/25 bg-white shadow-lg">
              {brokenImages[slide.id] ? (
                <div className="w-full h-full flex items-center justify-center bg-[#EEF5FC] text-[#014EA2] text-xs font-semibold">
                  {storeName}
                </div>
              ) : (
                <img
                  src={slide.imgSrc}
                  alt={slide.imgAlt}
                  className="w-full h-full object-cover"
                  onError={() => setBrokenImages((prev) => ({ ...prev, [slide.id]: true }))}
                />
              )}
            </div>
          </div>
        </div>

        {/* Left/Right Slider Arrows */}
        {slides.length > 1 ? (
        <>
        <button
          type="button"
          onClick={() => moveSlide(-1)}
          title="Slide sebelumnya"
          aria-label="Slide sebelumnya"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#0F172A] shadow flex items-center justify-center font-bold cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => moveSlide(1)}
          title="Slide berikutnya"
          aria-label="Slide berikutnya"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#0F172A] shadow flex items-center justify-center font-bold cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
        </>
        ) : null}
      </div>
    </section>
  )
}

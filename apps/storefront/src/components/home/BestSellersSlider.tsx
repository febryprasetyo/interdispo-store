"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { BestSellersConfig, Product } from "@/lib/api/types"
import { MOCK_BEST_SELLERS } from "@/lib/api/mocks/unification-mock"
import { isSafeHref } from "@/lib/cms/icon-map"
import { ProductCard } from "@/components/product/ProductCard"

export interface BestSellersSliderProps {
  products: Product[]
  config?: BestSellersConfig
}

export function BestSellersSlider({
  products,
  config = MOCK_BEST_SELLERS,
}: BestSellersSliderProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [pageIndex, setPageIndex] = useState(0)

  const maxItems = Math.min(Math.max(config.maxItems || 10, 1), 12)
  const topProducts = products.slice(0, maxItems)

  if (!config.enabled || topProducts.length === 0) {
    return null
  }

  function scrollByDirection(dir: "prev" | "next") {
    const el = scrollRef.current
    if (!el) return
    const step = el.clientWidth * 0.85
    el.scrollBy({
      left: dir === "next" ? step : -step,
      behavior: "smooth",
    })
  }

  function handleScroll() {
    const el = scrollRef.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    const ratio = el.scrollLeft / (el.scrollWidth - el.clientWidth)
    setPageIndex(Math.min(2, Math.round(ratio * 2)))
  }

  return (
    <section aria-labelledby="best-sellers-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="best-sellers-heading" className="text-lg font-bold text-[#0F172A]">
            {config.heading}
          </h2>
          {config.subheading ? (
            <p className="text-xs text-[#64748B] mt-0.5">{config.subheading}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 mr-2">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className={`h-1.5 rounded-full transition-all ${
                  pageIndex === dot ? "w-5 bg-[#014EA2]" : "w-1.5 bg-slate-300"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollByDirection("prev")}
            aria-label="Produk terlaris sebelumnya"
            className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#014EA2] hover:text-[#014EA2] text-slate-700 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDirection("next")}
            aria-label="Produk terlaris berikutnya"
            className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#014EA2] hover:text-[#014EA2] text-slate-700 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {config.ctaLabel && isSafeHref(config.ctaHref) ? (
            <Link
              href={config.ctaHref}
              className="ml-2 text-xs font-semibold text-[#014EA2] hover:text-[#01244D] transition-colors whitespace-nowrap"
            >
              {config.ctaLabel}
            </Link>
          ) : null}
        </div>
      </div>

      {/* Top-Selling Horizontal Slider */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex gap-3.5 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 scroll-smooth"
        style={{ scrollbarWidth: "thin" }}
      >
        {topProducts.map((product) => (
          <div
            key={product.id}
            className="snap-start shrink-0 w-[calc(50%-7px)] sm:w-[calc(33.333%-10px)] lg:w-[calc(25%-12px)] 2xl:w-[calc(20%-13px)]"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  )
}

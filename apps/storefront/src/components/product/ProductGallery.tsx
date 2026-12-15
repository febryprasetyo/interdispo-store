"use client"

import Image from "next/image"

import { useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import type { Product } from "@/lib/data/types"
import { canOptimizeImage } from "@/lib/media/image-optimization"
import { ProductImage } from "./ProductImage"

interface ProductGalleryProps {
  product: Product
}

export function ProductGallery({ product }: ProductGalleryProps) {
  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : []
  const [activeImage, setActiveImage] = useState(0)
  const mainImage = images[Math.min(activeImage, images.length - 1)] ?? ""
  const [zoomOpen, setZoomOpen] = useState(false)

  const hasMultipleImages = images.length > 1
  const goPrev = () => setActiveImage((prev) => (prev - 1 + images.length) % images.length)
  const goNext = () => setActiveImage((prev) => (prev + 1) % images.length)

  useEffect(() => {
    if (!zoomOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false)
      else if (hasMultipleImages && e.key === "ArrowLeft") goPrev()
      else if (hasMultipleImages && e.key === "ArrowRight") goNext()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [zoomOpen, hasMultipleImages, images.length])

  return (
    <div className="space-y-3">
      {/* Main Product Image Frame */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          aria-label={`Perbesar foto ${product.title}`}
          className="relative block aspect-square w-full bg-slate-50 overflow-hidden cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#014EA2]"
        >
          {/* Discount Badge if applicable */}
          {product.discountPercent && product.discountPercent > 0 && (
            <span className="absolute bottom-3 left-3 z-10 inline-flex items-center px-2.5 py-1 rounded-md bg-[#DD0E1A] text-white text-xs font-bold font-mono tabular-nums shadow-sm pointer-events-none">
              HEMAT {product.discountPercent}%
            </span>
          )}

          {/* Main Product Photo */}
          <ProductImage
            src={mainImage}
            alt={product.title}
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
            className="w-full h-full object-cover"
          />
        </button>

        {/* Product photo thumbnails (all images managed in Admin) */}
        {images.length > 1 ? (
          <div className="p-3 sm:p-4 border-t border-slate-100">
            <div className="flex gap-2 overflow-x-auto" aria-label="Foto produk">
              {images.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  aria-label={`Foto ${idx + 1}`}
                  aria-current={idx === activeImage ? "true" : undefined}
                  className={`relative w-16 h-16 shrink-0 rounded-lg border-2 overflow-hidden bg-slate-50 transition-colors ${
                    idx === activeImage ? "border-[#014EA2]" : "border-slate-200 hover:border-[#014EA2]/50"
                  }`}
                >
                  <Image src={src} alt="" fill unoptimized={!canOptimizeImage(src)} sizes="64px" className="object-cover" />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Zoom Lightbox Modal (Tokopedia-style gallery with prev/next & thumbnail grid) */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${product.title}`}
        >
          <div
            className="fixed inset-0 bg-slate-900/70"
            onClick={() => setZoomOpen(false)}
          />
          <div className="relative z-10 w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#01244D] text-white shrink-0">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{product.shortName}</p>
                <p className="text-[11px] font-mono tabular-nums text-slate-300">
                  {product.metadata.nie_akd_akl ?? product.sku}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Tutup pratinjau"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body: Large Main Image + Prev/Next Arrows + Thumbnail Grid */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div
                className={
                  hasMultipleImages
                    ? "grid grid-cols-1 md:grid-cols-[1fr_240px] gap-6 items-start"
                    : "flex items-center justify-center"
                }
              >
                {/* Main Image Stage with Prev/Next Controls */}
                <div className="relative flex items-center justify-center bg-white min-h-[300px] sm:min-h-[440px]">
                  {hasMultipleImages && (
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Foto sebelumnya"
                      className="absolute left-0 sm:left-2 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:border-[#014EA2] hover:text-[#014EA2] transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  )}

                  <div className="w-full max-w-[480px] aspect-square flex items-center justify-center overflow-hidden">
                    <ProductImage
                      src={mainImage}
                      alt={product.title}
                      className="w-full h-full object-contain bg-white"
                    />
                  </div>

                  {hasMultipleImages && (
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Foto selanjutnya"
                      className="absolute right-0 sm:right-2 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:border-[#014EA2] hover:text-[#014EA2] transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  )}
                </div>

                {/* Right Panel: Gambar Barang Thumbnail Grid */}
                {hasMultipleImages && (
                  <div className="space-y-3">
                    <p className="text-sm font-bold text-[#0F172A]">Gambar Barang</p>
                    <div
                      className="flex md:grid md:grid-cols-3 gap-2.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0"
                      aria-label="Daftar foto produk"
                    >
                      {images.map((src, idx) => (
                        <button
                          key={`modal-${src}-${idx}`}
                          type="button"
                          onClick={() => setActiveImage(idx)}
                          aria-label={`Pilih foto ${idx + 1}`}
                          aria-current={idx === activeImage ? "true" : undefined}
                          className={`relative w-16 h-16 md:w-full md:h-auto md:aspect-square shrink-0 rounded-xl border-2 overflow-hidden bg-slate-50 transition-colors ${
                            idx === activeImage
                              ? "border-[#014EA2] ring-2 ring-[#014EA2]/20"
                              : "border-slate-200 hover:border-[#014EA2]/50"
                          }`}
                        >
                          <Image src={src} alt="" fill unoptimized={!canOptimizeImage(src)} sizes="96px" className="object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

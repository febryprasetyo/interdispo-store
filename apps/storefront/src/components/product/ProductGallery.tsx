"use client"

import { useState } from "react"
import { X } from "lucide-react"
import type { Product } from "@/lib/data/types"
import { ProductImage } from "./ProductImage"

interface ProductGalleryProps {
  product: Product
}

export function ProductGallery({ product }: ProductGalleryProps) {
  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : []
  const [activeImage, setActiveImage] = useState(0)
  const mainImage = images[Math.min(activeImage, images.length - 1)] ?? ""
  const [zoomOpen, setZoomOpen] = useState(false)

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
                  className={`w-16 h-16 shrink-0 rounded-lg border-2 overflow-hidden bg-slate-50 transition-colors ${
                    idx === activeImage ? "border-[#014EA2]" : "border-slate-200 hover:border-[#014EA2]/50"
                  }`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Zoom Lightbox Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${product.title}`}
        >
          <div
            className="fixed inset-0 bg-slate-900/70"
            onClick={() => setZoomOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xl bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#01244D] text-white">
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
            <div className="aspect-square w-full bg-white flex items-center justify-center overflow-hidden">
              <ProductImage
                src={mainImage}
                alt={product.title}
                className="w-full h-full object-contain bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

"use client"

import { useState } from "react"
import { CheckCircle2, ShieldCheck, X, ZoomIn } from "lucide-react"
import type { Product } from "@/lib/data/types"
import { ProductImage } from "./ProductImage"

interface ProductGalleryProps {
  product: Product
}

export function ProductGallery({ product }: ProductGalleryProps) {
  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : []
  const nie = product.metadata.nie_akd_akl?.trim()
  const brand = product.metadata.brand?.trim()
  const [activeImage, setActiveImage] = useState(0)
  const mainImage = images[Math.min(activeImage, images.length - 1)] ?? ""
  const [zoomOpen, setZoomOpen] = useState(false)

  const isSterile =
    product.metadata.sterilitas?.toLowerCase().includes("steril") &&
    !product.metadata.sterilitas?.toLowerCase().includes("non")

  return (
    <div className="space-y-3">
      {/* Main Product Image Frame */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="relative aspect-square w-full bg-slate-50 flex items-center justify-center overflow-hidden">
          {/* Top-Left AKD/AKL Ribbon */}
          {product.metadata.nie_akd_akl && (
            <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#01244D]/95 text-white text-[11px] font-bold font-mono tabular-nums shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-[#05B2B0]" aria-hidden="true" />
              <span>{product.metadata.nie_akd_akl}</span>
            </div>
          )}

          {/* Top-Right Sterilitas Badge */}
          {product.metadata.sterilitas && (
            <div
              className={`absolute top-3 right-3 z-10 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border shadow-sm ${
                isSterile
                  ? "bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]"
                  : "bg-white/95 text-slate-700 border-slate-300"
              }`}
            >
              {product.metadata.sterilitas}
            </div>
          )}

          {/* Discount Badge if applicable */}
          {product.discountPercent && product.discountPercent > 0 && (
            <div className="absolute bottom-3 left-3 z-10 inline-flex items-center px-2.5 py-1 rounded-md bg-[#DD0E1A] text-white text-xs font-bold font-mono tabular-nums shadow-sm">
              HEMAT {product.discountPercent}%
            </div>
          )}

          {/* Main Product Photo */}
          <ProductImage
            src={mainImage}
            alt={product.title}
            className="w-full h-full object-cover"
          />

          {/* Zoom Badge Button */}
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="Perbesar tampilan produk"
            className="absolute bottom-3 right-3 z-10 min-h-[44px] min-w-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/95 border border-slate-300 shadow-sm text-xs font-semibold text-[#01244D] hover:bg-[#EEF5FC] hover:border-[#014EA2] transition-colors"
          >
            <ZoomIn className="w-4 h-4 text-[#014EA2]" aria-hidden="true" />
            <span className="hidden sm:inline">Perbesar</span>
          </button>
        </div>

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

      {/* AKD/AKL Verification Strip — hanya bila nomor izin edar tersedia */}
      {nie ? (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3.5 flex items-start gap-3">
          <CheckCircle2
            className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-[#01244D]">
              Jaminan Produk Resmi{brand ? ` ${brand}` : ""}
            </p>
            <p className="text-slate-700 mt-0.5">
              Izin Edar Kemenkes RI{" "}
              <span className="font-mono tabular-nums font-bold text-[#15803D]">
                {nie}
              </span>{" "}
              • Kemasan {product.metadata.kemasan_unit}.
            </p>
          </div>
        </div>
      ) : null}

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

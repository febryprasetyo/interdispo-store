"use client"

import { useState } from "react"
import {
  Bandage,
  CheckCircle2,
  Droplets,
  FlaskConical,
  Package,
  ShieldCheck,
  Sparkles,
  Syringe,
  Wind,
  X,
  ZoomIn,
} from "lucide-react"
import type { Product } from "@/lib/data/types"
import { ProductImage } from "./ProductImage"

interface ProductGalleryProps {
  product: Product
}

const VIEW_TABS = [
  { id: "product", label: "Visual Produk" },
  { id: "packaging", label: "Kemasan" },
  { id: "akd", label: "Izin Edar" },
  { id: "sterility", label: "Sterilitas" },
] as const

type ViewTabId = (typeof VIEW_TABS)[number]["id"]

const TAB_GRID_COLS: Record<number, string> = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" }

function getCategoryVisual(categorySlug: string) {
  switch (categorySlug) {
    case "infusi-injeksi":
      return {
        Icon: Syringe,
        bgTint: "bg-[#EEF5FC]",
        circleBg: "bg-[#DBEAFE]",
        iconColor: "text-[#014EA2]",
        accentLabel: "Infusi & Injeksi",
      }
    case "respirasi-oksigen":
      return {
        Icon: Wind,
        bgTint: "bg-[#ECFDF5]",
        circleBg: "bg-[#CCFBF1]",
        iconColor: "text-[#048987]",
        accentLabel: "Respirasi & Oksigen",
      }
    case "wound-care-bedah":
      return {
        Icon: Bandage,
        bgTint: "bg-[#EEF5FC]",
        circleBg: "bg-[#E0F2FE]",
        iconColor: "text-[#014EA2]",
        accentLabel: "Wound Care & Bedah",
      }
    case "kateter-perawatan":
      return {
        Icon: Droplets,
        bgTint: "bg-[#F0F9FF]",
        circleBg: "bg-[#BAE6FD]",
        iconColor: "text-[#01244D]",
        accentLabel: "Kateter & Perawatan",
      }
    case "apd-proteksi":
      return {
        Icon: ShieldCheck,
        bgTint: "bg-[#ECFDF5]",
        circleBg: "bg-[#D1FAE5]",
        iconColor: "text-[#048987]",
        accentLabel: "APD & Proteksi",
      }
    case "lab-rapid-test":
    default:
      return {
        Icon: FlaskConical,
        bgTint: "bg-[#EEF5FC]",
        circleBg: "bg-[#DBEAFE]",
        iconColor: "text-[#01244D]",
        accentLabel: "Lab & Rapid Test",
      }
  }
}

export function ProductGallery({ product }: ProductGalleryProps) {
  const [activeView, setActiveView] = useState<ViewTabId>("product")
  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : []
  const nie = product.metadata.nie_akd_akl?.trim()
  const brand = product.metadata.brand?.trim()
  // Tab "Izin Edar" & "Sterilitas" hanya muncul bila datanya ada di CMS.
  const viewTabs = VIEW_TABS.filter(
    (tab) => (tab.id !== "akd" || Boolean(nie)) && (tab.id !== "sterility" || Boolean(product.metadata.sterilitas))
  )
  const [activeImage, setActiveImage] = useState(0)
  const mainImage = images[Math.min(activeImage, images.length - 1)] ?? ""
  const [zoomOpen, setZoomOpen] = useState(false)

  const visual = getCategoryVisual(product.categorySlug)
  const isSterile =
    product.metadata.sterilitas?.toLowerCase().includes("steril") &&
    !product.metadata.sterilitas?.toLowerCase().includes("non")

  const renderMainStageContent = (large = false) => {
    if (activeView === "packaging") {
      return (
        <div className="flex flex-col items-center text-center px-6">
          <div
            className={`${large ? "w-32 h-32" : "w-24 h-24"} rounded-full ${visual.circleBg} flex items-center justify-center mb-4`}
          >
            <Package
              className={`${large ? "w-16 h-16" : "w-12 h-12"} ${visual.iconColor}`}
              strokeWidth={1.6}
            />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Satuan Kemasan Resmi
          </p>
          <p className="text-lg sm:text-xl font-extrabold text-[#01244D] mb-2">
            {product.metadata.kemasan_unit}
          </p>
          <p className="font-mono tabular-nums text-xs text-slate-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
            Berat: {product.weightGrams} g • Dimensi: {product.dimensionsCm}
          </p>
        </div>
      )
    }

    if (activeView === "akd") {
      return (
        <div className="flex flex-col items-center text-center px-6">
          <div
            className={`${large ? "w-32 h-32" : "w-24 h-24"} rounded-full bg-[#D1FAE5] flex items-center justify-center mb-4`}
          >
            <ShieldCheck
              className={`${large ? "w-16 h-16" : "w-12 h-12"} text-[#15803D]`}
              strokeWidth={1.6}
            />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#15803D] mb-1">
            Terdaftar Resmi Kemenkes RI
          </p>
          <p className="font-mono tabular-nums text-lg sm:text-xl font-extrabold text-[#01244D] bg-white px-4 py-2 rounded-lg border border-slate-200 mb-2">
            {nie}
          </p>
          <p className="text-xs text-slate-600 max-w-xs">
            {brand ? `100% Original ${brand} ` : "Produk original "}dengan nomor batch &amp; tanggal
            kedaluwarsa tercetak pada kemasan.
          </p>
        </div>
      )
    }

    if (activeView === "sterility") {
      return (
        <div className="flex flex-col items-center text-center px-6">
          <div
            className={`${large ? "w-32 h-32" : "w-24 h-24"} rounded-full ${isSterile ? "bg-[#CCFBF1]" : "bg-slate-200"} flex items-center justify-center mb-4`}
          >
            <Sparkles
              className={`${large ? "w-16 h-16" : "w-12 h-12"} ${isSterile ? "text-[#048987]" : "text-slate-700"}`}
              strokeWidth={1.6}
            />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Status Sterilitas Produk
          </p>
          <p className="text-lg sm:text-xl font-extrabold text-[#01244D] mb-2">
            {product.metadata.sterilitas ?? "Standar Medis"}
          </p>
          <p className="text-xs text-slate-600 max-w-xs">
            {isSterile
              ? "Disegel steril individual dari pabrik. Jangan gunakan bila segel kemasan rusak atau terbuka."
              : "Produk higienis sekali pakai standar fasilitas kesehatan, dikemas rapat anti debu."}
          </p>
        </div>
      )
    }

    return (
      <div className="flex flex-col items-center justify-center w-full h-full p-6">
        <div
          className={`w-full ${
            large ? "max-w-[340px] h-[240px]" : "max-w-[260px] h-[200px] sm:max-w-[300px] sm:h-[230px]"
          } rounded-xl bg-white border border-slate-200 flex items-center justify-center p-4 mb-3`}
        >
          <ProductImage
            src={mainImage}
            alt={product.title}
            className="w-full h-full object-contain"
          />
        </div>
        <p className="font-mono tabular-nums text-[11px] text-slate-500">
          {brand ? <>{brand} &bull; </> : null}SKU: {product.sku}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Main Clinical Frame */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4">
        <div
          className={`relative aspect-[4/3] sm:aspect-square w-full rounded-xl ${visual.bgTint} border border-slate-200/80 flex items-center justify-center overflow-hidden`}
        >
          {/* Top-Left AKD/AKL Ribbon */}
          {product.metadata.nie_akd_akl && (
            <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#01244D] text-white text-[11px] font-bold font-mono tabular-nums">
              <ShieldCheck className="w-3.5 h-3.5 text-[#05B2B0]" aria-hidden="true" />
              <span>{product.metadata.nie_akd_akl}</span>
            </div>
          )}

          {/* Top-Right Sterilitas Badge */}
          {product.metadata.sterilitas && (
            <div
              className={`absolute top-3 right-3 z-10 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                isSterile
                  ? "bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]"
                  : "bg-white text-slate-700 border-slate-300"
              }`}
            >
              {product.metadata.sterilitas}
            </div>
          )}

          {/* Discount Badge if applicable */}
          {product.discountPercent && product.discountPercent > 0 && (
            <div className="absolute bottom-3 left-3 z-10 inline-flex items-center px-2.5 py-1 rounded-md bg-[#DD0E1A] text-white text-xs font-bold font-mono tabular-nums">
              HEMAT {product.discountPercent}%
            </div>
          )}

          {/* Main Clinical Diagram / Visual */}
          {renderMainStageContent(false)}

          {/* Zoom Badge Button */}
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="Perbesar tampilan produk"
            className="absolute bottom-3 right-3 z-10 min-h-[44px] min-w-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#01244D] hover:bg-[#EEF5FC] hover:border-[#014EA2] transition-colors"
          >
            <ZoomIn className="w-4 h-4 text-[#014EA2]" aria-hidden="true" />
            <span className="hidden sm:inline">Perbesar</span>
          </button>
        </div>

        {/* Product photo thumbnails (all images managed in Admin) */}
        {activeView === "product" && images.length > 1 ? (
          <div className="flex gap-2 mt-3 overflow-x-auto" aria-label="Foto produk">
            {images.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveImage(idx)}
                aria-label={`Foto ${idx + 1}`}
                aria-current={idx === activeImage ? "true" : undefined}
                className={`w-16 h-16 shrink-0 rounded-lg border bg-white p-1 transition-colors ${
                  idx === activeImage ? "border-[#014EA2]" : "border-slate-200 hover:border-[#014EA2]/50"
                }`}
              >
                <img src={src} alt="" className="w-full h-full object-contain" />
              </button>
            ))}
          </div>
        ) : null}

        {/* 4 Interactive Clinical Thumbnails */}
        <div
          className={`grid ${TAB_GRID_COLS[viewTabs.length] ?? "grid-cols-4"} gap-2 mt-3`}
          role="tablist"
          aria-label="Pilihan tampilan visual produk"
        >
          {viewTabs.map((tab) => {
            const isActive = activeView === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveView(tab.id)}
                className={`min-h-[44px] px-2 py-2 rounded-lg border text-[11px] sm:text-xs font-semibold transition-colors text-center ${
                  isActive
                    ? "bg-[#EEF5FC] border-[#014EA2] text-[#014EA2]"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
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
            <div
              className={`aspect-[4/3] w-full ${visual.bgTint} flex items-center justify-center p-6`}
            >
              {renderMainStageContent(true)}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

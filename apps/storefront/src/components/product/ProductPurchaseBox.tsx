"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  XCircle,
  Zap,
} from "lucide-react"
import type { Product, ProductVariant } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"
import { useCart } from "@/context/CartContext"

interface ProductPurchaseBoxProps {
  product: Product
}

export function ProductPurchaseBox({ product }: ProductPurchaseBoxProps) {
  const router = useRouter()
  const { addItem, openDrawer } = useCart()

  const variants = product.variants && product.variants.length > 0 ? product.variants : undefined
  const defaultVariant = variants
    ? variants.find((v) => v.stock > 0) ?? variants[0]
    : undefined

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    defaultVariant
  )
  const [quantity, setQuantity] = useState<number>(1)
  const [justAdded, setJustAdded] = useState<boolean>(false)

  const activePrice = selectedVariant?.price ?? product.price
  const activeOriginalPrice =
    selectedVariant?.originalPrice ?? product.originalPrice
  const activeStock = selectedVariant?.stock ?? product.stock
  const activeSku = selectedVariant?.sku ?? product.sku

  const isOutOfStock = activeStock <= 0
  const isLowStock = activeStock > 0 && activeStock < 10
  const isAtMaxStock = !isOutOfStock && quantity >= activeStock

  const discountPercent =
    activeOriginalPrice && activeOriginalPrice > activePrice
      ? Math.round(
          ((activeOriginalPrice - activePrice) / activeOriginalPrice) * 100
        )
      : product.discountPercent

  const handleSelectVariant = (variant: ProductVariant) => {
    setSelectedVariant(variant)
    setQuantity((prev) => {
      if (variant.stock <= 0) return 1
      return Math.min(Math.max(1, prev), variant.stock)
    })
  }

  const handleDecrement = () => {
    setQuantity((prev) => Math.max(1, prev - 1))
  }

  const handleIncrement = () => {
    if (isOutOfStock) return
    setQuantity((prev) => Math.min(activeStock, prev + 1))
  }

  const handleAddToCart = () => {
    if (isOutOfStock) return
    addItem(product, quantity, selectedVariant)
    setJustAdded(true)
    openDrawer()
    setTimeout(() => setJustAdded(false), 1800)
  }

  const handleBuyNow = () => {
    if (isOutOfStock) return
    addItem(product, quantity, selectedVariant)
    router.push("/checkout")
  }

  const waMessage = encodeURIComponent(
    `Halo Interdispo CS, saya ingin menanyakan produk:\n` +
      `- Produk: ${product.title}\n` +
      (selectedVariant ? `- Varian: ${selectedVariant.label}\n` : "") +
      `- SKU: ${activeSku}\n` +
      (product.metadata.nie_akd_akl
        ? `- Izin Edar: ${product.metadata.nie_akd_akl}\n`
        : "") +
      `Apakah stok siap kirim hari ini?`
  )
  const waHref = `https://wa.me/6281120004700?text=${waMessage}`

  return (
    <>
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        {/* Top Badges Row */}
        <div className="flex items-center flex-wrap gap-2">
          {product.metadata.nie_akd_akl && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EEF5FC] text-[#014EA2] border border-[#014EA2]/20 font-mono tabular-nums text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {product.metadata.nie_akd_akl}
            </span>
          )}
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#01244D] text-white text-[11px] font-bold uppercase tracking-wider">
            {product.metadata.brand} ORIGINAL
          </span>
          {product.metadata.sterilitas && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#15803D] border border-[#A7F3D0] text-[11px] font-bold">
              {product.metadata.sterilitas}
            </span>
          )}
        </div>

        {/* Title & Rating */}
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-[#01244D] leading-snug tracking-tight">
            {product.title}
          </h1>
          <div className="mt-2.5 flex items-center flex-wrap gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
              <Star
                className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]"
                aria-hidden="true"
              />
              <span className="font-mono tabular-nums">
                {product.rating.toFixed(1)}
              </span>
              <span className="text-slate-500 font-normal">
                ({product.reviewCount} ulasan)
              </span>
            </span>
            <span className="text-slate-300" aria-hidden="true">
              •
            </span>
            <span className="font-mono tabular-nums text-slate-600">
              {product.soldCount} terjual
            </span>
            <span className="text-slate-300" aria-hidden="true">
              •
            </span>
            <span className="font-mono tabular-nums text-slate-500 text-xs">
              SKU: {activeSku}
            </span>
          </div>
        </div>

        {/* Price Block (Flat Soft Clinical Blue Highlight) */}
        <div className="bg-[#EEF5FC] border border-slate-200 rounded-xl p-4">
          <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#014EA2]">
              {formatRupiah(activePrice)}
            </span>
            {activeOriginalPrice && activeOriginalPrice > activePrice && (
              <span className="text-sm sm:text-base font-mono tabular-nums text-slate-400 line-through">
                {formatRupiah(activeOriginalPrice)}
              </span>
            )}
            {discountPercent && discountPercent > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#DD0E1A] text-white font-mono tabular-nums text-xs font-bold">
                -{discountPercent}%
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1.5 font-medium">
            Satuan Kemasan:{" "}
            <strong className="text-[#01244D]">
              {product.metadata.kemasan_unit}
            </strong>
          </p>
        </div>

        {/* Stock Status Indicator */}
        <div aria-live="polite">
          {isOutOfStock ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm font-bold text-[#DD0E1A]">
              <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Stok Habis Saat Ini</span>
            </div>
          ) : isLowStock ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs sm:text-sm font-bold text-[#B45309]">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Stok Menipis — Tersisa{" "}
                <span className="font-mono tabular-nums">{activeStock}</span>{" "}
                unit
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs sm:text-sm font-bold text-[#15803D]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Stok Tersedia (
                <span className="font-mono tabular-nums">{activeStock}</span>{" "}
                unit siap kirim)
              </span>
            </div>
          )}
        </div>

        {/* Interactive Variant Chips */}
        {variants && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#01244D]">
                Pilih Varian / Ukuran
              </span>
              {selectedVariant && (
                <span className="text-xs font-semibold text-[#014EA2]">
                  {selectedVariant.label}
                </span>
              )}
            </div>
            <div
              className="flex flex-wrap gap-2"
              role="radiogroup"
              aria-label="Pilih varian produk"
            >
              {variants.map((variant) => {
                const isSelected = selectedVariant?.id === variant.id
                const variantOos = variant.stock <= 0
                return (
                  <button
                    key={variant.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={variantOos}
                    onClick={() => handleSelectVariant(variant)}
                    className={`min-h-[44px] px-4 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors ${
                      variantOos
                        ? "bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed"
                        : isSelected
                          ? "bg-[#EEF5FC] border-[#014EA2] text-[#014EA2] ring-1 ring-[#014EA2]"
                          : "bg-white border-slate-300 text-slate-700 hover:border-[#014EA2] hover:bg-slate-50"
                    }`}
                  >
                    {variant.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Quantity Stepper (Min 44px Touch Targets) */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#01244D]">
                Jumlah
              </span>
              <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={handleDecrement}
                  disabled={isOutOfStock || quantity <= 1}
                  aria-label="Kurangi jumlah"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#01244D] hover:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span
                  aria-live="polite"
                  className="min-w-[48px] text-center font-mono tabular-nums text-sm font-bold text-[#01244D] select-none"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={handleIncrement}
                  disabled={isOutOfStock || isAtMaxStock}
                  aria-label="Tambah jumlah"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#01244D] hover:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-sm text-slate-600">
              Subtotal:{" "}
              <strong className="font-mono tabular-nums text-base text-[#01244D]">
                {formatRupiah(activePrice * quantity)}
              </strong>
            </div>
          </div>

          {isAtMaxStock && (
            <p
              aria-live="polite"
              className="text-xs font-semibold text-[#B45309]"
            >
              Maksimal{" "}
              <span className="font-mono tabular-nums">{activeStock}</span> unit
              tersedia saat ini.
            </p>
          )}
        </div>

        {/* Desktop & Inline Primary CTAs */}
        <div className="space-y-3 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#014EA2] hover:bg-[#01244D] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Ditambahkan ke Keranjang</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  <span>Tambah ke Keranjang</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleBuyNow}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#01244D] hover:bg-[#014EA2] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors"
            >
              <Zap className="w-4 h-4" aria-hidden="true" />
              <span>Beli Sekarang</span>
            </button>
          </div>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Tanya Produk via WhatsApp</span>
          </a>
        </div>

        {/* Compact Fulfillment & Trust Footer */}
        <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
          <div className="flex items-start gap-2">
            <Truck
              className="w-4 h-4 text-[#048987] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Kirim Same-Day via Gojek/Grab Instant &amp; JNE/SiCepat/J&amp;T
              ke seluruh Indonesia
            </span>
          </div>
          <div className="flex items-start gap-2">
            <ShieldCheck
              className="w-4 h-4 text-[#014EA2] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Stok real-time anti batal &amp; garansi penggantian dengan video
              unboxing
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Mobile / Tablet Bottom CTA Bar (positioned cleanly above MobileNav on < md) */}
      <div className="lg:hidden fixed bottom-[57px] md:bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-4 py-2.5 shadow-md">
        <div className="max-w-[1536px] mx-auto flex items-center gap-2.5">
          <div className="hidden sm:block pr-2">
            <p className="text-[11px] text-slate-500">Total ({quantity} item)</p>
            <p className="font-mono tabular-nums text-sm font-extrabold text-[#014EA2]">
              {formatRupiah(activePrice * quantity)}
            </p>
          </div>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Tanya produk via WhatsApp"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg bg-[#16A34A] text-white hover:bg-[#15803D] shrink-0"
          >
            <MessageCircle className="w-5 h-5" />
          </a>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#014EA2] hover:bg-[#01244D] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-bold transition-colors"
          >
            <ShoppingCart className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>+ Keranjang</span>
          </button>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleBuyNow}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#01244D] hover:bg-[#014EA2] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-bold transition-colors"
          >
            <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Beli Sekarang</span>
          </button>
        </div>
      </div>
    </>
  )
}

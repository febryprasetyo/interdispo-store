"use client"

import Link from "next/link"
import { ShoppingCart } from "lucide-react"
import type { Product } from "@/lib/data/types"
import { formatRupiah } from "@/lib/data/format"
import { useCart } from "@/context/CartContext"
import { ProductImage } from "./ProductImage"

export function ProductCard({
  product,
  compact = false,
}: {
  product: Product
  compact?: boolean
}) {
  const { addItem, openDrawer } = useCart()
  const isOutOfStock = product.stock <= 0
  const isLowStock = product.stock > 0 && product.stock < 10

  // Jenis izin edar hanya ditampilkan bila nomor izin edar tersedia.
  const nie = product.metadata.nie_akd_akl?.trim()
  const permitType = nie ? (nie.toUpperCase().startsWith("AKL") ? "AKL" : "AKD") : null
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price)

  function handleAddToCart(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock) return
    addItem(product)
    openDrawer()
  }

  if (compact) {
    return (
      <article className="bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-xl sm:rounded-2xl overflow-hidden flex flex-col justify-between transition h-full">
        <div>
          <Link
            href={`/produk/${product.slug}`}
            className="relative block aspect-square w-full bg-slate-50 overflow-hidden"
            aria-label={`Lihat detail ${product.title}`}
          >
            <ProductImage
              src={product.imageUrl}
              alt={product.title}
              className="w-full h-full object-cover"
            />
            {hasDiscount && product.discountPercent && product.discountPercent > 0 ? (
              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#DD0E1A] text-white font-mono text-[10px] font-bold leading-none">
                -{product.discountPercent}%
              </span>
            ) : null}
          </Link>

          <div className="px-2 pt-1.5 sm:px-3 sm:pt-2.5">
            <Link href={`/produk/${product.slug}`} className="block">
              <h4 className="text-[11.5px] sm:text-[13px] font-semibold sm:font-bold text-[#0F172A] hover:text-[#014EA2] leading-snug line-clamp-2 transition-colors">
                {product.title}
              </h4>
            </Link>
            <p className="text-[10px] sm:text-[11.5px] text-[#64748B] mt-0.5 truncate">
              {product.metadata.kemasan_unit}
              {permitType ? <> &bull; {permitType}</> : null}
            </p>
          </div>
        </div>

        <div className="px-2 pb-2 pt-1.5 sm:px-3 sm:pb-3 sm:pt-2">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="min-w-0">
              <div className="font-mono text-[13px] sm:text-[15px] font-extrabold tabular-nums text-[#014EA2] leading-tight">
                {formatRupiah(product.price)}
              </div>
              {hasDiscount && product.originalPrice && (
                <div className="font-mono text-[9.5px] sm:text-[10px] tabular-nums text-[#94A3B8] line-through leading-tight">
                  {formatRupiah(product.originalPrice)}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              title={isOutOfStock ? "Stok habis" : "Tambah ke keranjang"}
              aria-label={`Tambah ${product.title} ke keranjang`}
              className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl inline-flex items-center justify-center text-sm sm:text-base font-bold transition shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2] ${
                isOutOfStock
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-[#E8F2FC] hover:bg-[#014EA2] text-[#014EA2] hover:text-white cursor-pointer"
              }`}
            >
              +
            </button>
          </div>
        </div>
      </article>
    )
  }

  const variantBadge =
    product.variants && product.variants.length > 0
      ? `${product.variants.length} Ukuran`
      : "Original"

  return (
    <article className="bg-white border border-[#E2E8F0] hover:border-[#014EA2]/40 rounded-xl sm:rounded-2xl overflow-hidden shadow-[0_2px_8px_rgba(15,23,42,0.04)] flex flex-col justify-between transition h-full">
      <div>
        {/* Full-bleed 1:1 Product Image */}
        <Link
          href={`/produk/${product.slug}`}
          className="relative block aspect-square w-full bg-slate-50 overflow-hidden"
          aria-label={`Lihat detail ${product.title}`}
        >
          <ProductImage
            src={product.imageUrl}
            alt={product.title}
            className="w-full h-full object-cover"
          />
          {hasDiscount && product.discountPercent && product.discountPercent > 0 ? (
            <span className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 px-1.5 py-0.5 rounded bg-[#DD0E1A] text-white font-mono text-[10px] font-bold leading-none shadow-xs">
              -{product.discountPercent}%
            </span>
          ) : null}
        </Link>

        <div className="px-2 pt-2 sm:px-3.5 sm:pt-3">
          {/* Meta Row: Variant Pill + Packaging Unit */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="px-1.5 py-0.5 sm:px-2 rounded bg-[#EEF5FC] text-[#014EA2] text-[9.5px] sm:text-[11px] font-semibold shrink-0 leading-tight">
              {variantBadge}
            </span>
            <span className="text-[10px] sm:text-xs text-[#64748B] truncate">
              {product.metadata.kemasan_unit}
            </span>
          </div>

          {/* Product Title */}
          <Link href={`/produk/${product.slug}`} className="block mt-1 sm:mt-2">
            <h4 className="text-[11.5px] sm:text-[14px] md:text-[15px] font-semibold sm:font-bold text-[#0F172A] hover:text-[#014EA2] leading-snug line-clamp-2 transition-colors">
              {product.title}
            </h4>
          </Link>
        </div>
      </div>

      <div className="px-2 pb-2 mt-1.5 sm:px-3.5 sm:pb-3.5 sm:mt-2.5">
        {/* Price Row */}
        <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 sm:gap-2">
          <span className="font-mono text-[13px] sm:text-[18px] md:text-[19px] font-extrabold tabular-nums text-[#014EA2] leading-tight">
            {formatRupiah(product.price)}
          </span>
          {hasDiscount && product.originalPrice && (
            <span className="font-mono text-[10px] sm:text-xs tabular-nums text-[#94A3B8] line-through leading-tight">
              {formatRupiah(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Status Row */}
        <div className="mt-1 sm:mt-2.5 flex items-center justify-between gap-1.5 text-[10px] sm:text-xs">
          {isOutOfStock ? (
            <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[#DD0E1A] font-medium">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#DD0E1A] shrink-0" />
              <span>Stok Habis</span>
            </span>
          ) : isLowStock ? (
            <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[#B45309] font-medium">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#B45309] shrink-0" />
              <span>Sisa {product.stock}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[#15803D] font-medium">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#15803D] shrink-0" />
              <span>Stok Tersedia</span>
            </span>
          )}
        </div>

        {/* Compact Mobile / Full Clinical Teal CTA Button */}
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          aria-label={`Tambah ${product.title} ke keranjang`}
          className={`mt-2 sm:mt-3 w-full min-h-[30px] sm:min-h-[44px] rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#048987] ${
            isOutOfStock
              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
              : "bg-[#048987] hover:bg-[#037270] text-white cursor-pointer"
          }`}
        >
          <ShoppingCart className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
          <span>{isOutOfStock ? "Stok Habis" : "+ Keranjang"}</span>
        </button>
      </div>
    </article>
  )
}

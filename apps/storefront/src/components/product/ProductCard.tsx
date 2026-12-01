"use client"

import Link from "next/link"
import { ShoppingCart } from "lucide-react"
import type { Product } from "@/lib/data/types"
import { formatRupiah, formatSoldCount } from "@/lib/data/format"
import { useCart } from "@/context/CartContext"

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

  const permitType = product.metadata.nie_akd_akl?.toUpperCase().startsWith("AKL")
    ? "AKL"
    : "AKD"

  function handleAddToCart(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock) return
    addItem(product)
    openDrawer()
  }

  if (compact) {
    return (
      <article className="bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-2xl p-3 flex flex-col justify-between gap-2 transition h-full">
        <div>
          <Link
            href={`/produk/${product.slug}`}
            className="relative h-36 rounded-xl bg-[#F8FAFC] flex items-center justify-center overflow-hidden"
            aria-label={`Lihat detail ${product.title}`}
          >
            <img
              src={product.imageUrl}
              alt={product.title}
              className="w-full h-full object-contain p-2"
            />
          </Link>

          <Link href={`/produk/${product.slug}`} className="block mt-2">
            <h4 className="text-[13px] font-bold text-[#0F172A] hover:text-[#014EA2] leading-snug line-clamp-2 transition-colors">
              {product.title}
            </h4>
          </Link>
          <p className="text-[11.5px] text-[#64748B] mt-0.5 truncate">
            {product.metadata.kemasan_unit} &bull; {permitType}
          </p>
        </div>

        <div className="pt-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono text-[15px] font-extrabold tabular-nums text-[#014EA2]">
                {formatRupiah(product.price)}
              </div>
              {product.originalPrice && product.originalPrice > product.price && (
                <div className="font-mono text-[10px] tabular-nums text-[#94A3B8] line-through">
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
              className={`w-9 h-9 rounded-xl inline-flex items-center justify-center text-base font-bold transition shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2] ${
                isOutOfStock
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-[#E8F2FC] hover:bg-[#014EA2] text-[#014EA2] hover:text-white cursor-pointer"
              }`}
            >
              +
            </button>
          </div>

          <div className="text-[11px] text-[#64748B] tabular-nums">
            ★ {product.rating.toFixed(1)} | Terjual {formatSoldCount(product.soldCount)}
          </div>
        </div>
      </article>
    )
  }

  const sterilitasLower = product.metadata.sterilitas?.toLowerCase() ?? ""
  const isSteril = sterilitasLower.includes("steril") && !sterilitasLower.includes("non")
  const topLeftBadge = isSteril ? "STERIL" : "HIGIENIS"
  const permitBadge = `${permitType} KEMENKES`

  const variantBadge =
    product.variants && product.variants.length > 0
      ? `${product.variants.length} Ukuran`
      : "Original"

  const soldText = formatSoldCount(product.soldCount).replace(/\+$/, "")
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price)

  return (
    <article className="bg-white border border-[#E2E8F0] hover:border-[#014EA2]/40 rounded-2xl p-3.5 shadow-[0_2px_8px_rgba(15,23,42,0.04)] flex flex-col justify-between transition h-full">
      <div>
        {/* Image Frame with Top Pills */}
        <Link
          href={`/produk/${product.slug}`}
          className="relative block h-44 sm:h-48 rounded-xl bg-[#F8FAFC] flex items-center justify-center overflow-hidden"
          aria-label={`Lihat detail ${product.title}`}
        >
          <img
            src={product.imageUrl}
            alt={product.title}
            className="w-full h-full object-contain p-3"
          />
          <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
            <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-[#014EA2] text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wide shrink-0">
              {topLeftBadge}
            </span>
            <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-[#E0F7F6] text-[#048987] font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wide truncate min-w-0">
              {permitBadge}
            </span>
          </div>
        </Link>

        {/* Meta Row: Variant Pill + Packaging Unit */}
        <div className="mt-3 flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-[#EEF5FC] text-[#014EA2] text-[11px] font-semibold shrink-0">
            {variantBadge}
          </span>
          <span className="text-xs text-[#64748B] truncate">
            {product.metadata.kemasan_unit}
          </span>
        </div>

        {/* Product Title */}
        <Link href={`/produk/${product.slug}`} className="block mt-2">
          <h4 className="text-[14px] sm:text-[15px] font-bold text-[#0F172A] hover:text-[#014EA2] leading-snug line-clamp-2 transition-colors">
            {product.title}
          </h4>
        </Link>
      </div>

      <div className="mt-2.5">
        {/* Price Row */}
        <div className="flex items-baseline flex-wrap gap-2">
          <span className="font-mono text-[18px] sm:text-[19px] font-extrabold tabular-nums text-[#014EA2]">
            {formatRupiah(product.price)}
          </span>
          {hasDiscount && product.originalPrice && (
            <>
              <span className="font-mono text-xs tabular-nums text-[#94A3B8] line-through">
                {formatRupiah(product.originalPrice)}
              </span>
              {product.discountPercent && product.discountPercent > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#FEE2E2] text-[#DD0E1A] font-mono text-[10px] font-bold">
                  -{product.discountPercent}%
                </span>
              )}
            </>
          )}
        </div>

        {/* Status & Rating Row */}
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          {isOutOfStock ? (
            <span className="inline-flex items-center gap-1.5 text-[#DD0E1A] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#DD0E1A] shrink-0" />
              <span>Stok Habis</span>
            </span>
          ) : isLowStock ? (
            <span className="inline-flex items-center gap-1.5 text-[#B45309] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#B45309] shrink-0" />
              <span>Sisa {product.stock}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#15803D] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#15803D] shrink-0" />
              <span>Stok Tersedia</span>
            </span>
          )}

          <span className="text-[#64748B] font-medium tabular-nums shrink-0">
            ★ {product.rating.toFixed(1)} &bull; {soldText} terjual
          </span>
        </div>

        {/* Full-Width Clinical Teal CTA Button */}
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          aria-label={`Tambah ${product.title} ke keranjang`}
          className={`mt-3 w-full min-h-[44px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#048987] ${
            isOutOfStock
              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
              : "bg-[#048987] hover:bg-[#037270] text-white cursor-pointer"
          }`}
        >
          <ShoppingCart className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{isOutOfStock ? "Stok Habis" : "+ Keranjang"}</span>
        </button>
      </div>
    </article>
  )
}

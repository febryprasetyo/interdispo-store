"use client"

import { useEffect } from "react"
import Link from "next/link"
import {
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react"
import { useCart } from "@/context/CartContext"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { formatRupiah } from "@/lib/data/format"

export function CartDrawer() {
  const {
    items,
    totalItems,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart()
  const { businessRules } = useStoreSettings()
  const freeShippingThreshold = businessRules.freeShippingThreshold

  useEffect(() => {
    if (!isDrawerOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDrawer()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isDrawerOpen, closeDrawer])

  if (!isDrawerOpen) {
    return null
  }

  const remainingForFreeShipping =
    freeShippingThreshold > 0 ? Math.max(0, freeShippingThreshold - subtotal) : 0
  const isFreeShippingUnlocked =
    freeShippingThreshold <= 0 || subtotal >= freeShippingThreshold
  const progressPercent =
    freeShippingThreshold > 0
      ? Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))
      : 100

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/50 transition-opacity"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header - Deep Navy Flat Solid */}
        <div className="flex items-center justify-between bg-[#01244D] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#05B2B0]" aria-hidden="true" />
            <h2 id="cart-drawer-title" className="text-base font-bold">
              Keranjang Belanja
            </h2>
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#05B2B0] px-2 font-mono text-xs font-bold tabular-nums text-[#01244D]">
              {totalItems}
            </span>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Tutup keranjang belanja"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        {items.length > 0 && (
          <div
            className={`border-b px-5 py-3.5 ${
              isFreeShippingUnlocked
                ? "border-[#15803D]/20 bg-[#ECFDF5]"
                : "border-slate-200 bg-[#EEF5FC]"
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold">
              {isFreeShippingUnlocked ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                  <span className="text-[#15803D]">
                    Stok aman (Zero Oversell) • Gratis Ongkir Reguler aktif!
                  </span>
                </>
              ) : (
                <>
                  <Truck className="h-4 w-4 shrink-0 text-[#014EA2]" />
                  <span className="text-[#01244D]">
                    Tambah{" "}
                    <span className="font-mono font-bold tabular-nums text-[#014EA2]">
                      {formatRupiah(remainingForFreeShipping)}
                    </span>{" "}
                    lagi untuk Gratis Ongkir (min. {formatRupiah(freeShippingThreshold)})
                  </span>
                </>
              )}
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full transition-all duration-300 ${
                  isFreeShippingUnlocked ? "bg-[#15803D]" : "bg-[#014EA2]"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Item List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EEF5FC] text-[#014EA2]">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#01244D]">
                Keranjang Belanja Masih Kosong
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-slate-600">
                Temukan perlengkapan medis steril resmi Kemenkes RI (AKD/AKL) untuk kebutuhan rumah & klinik Anda.
              </p>
              <Link
                href="/katalog"
                onClick={closeDrawer}
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#014EA2] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#01244D] transition-colors"
              >
                Jelajahi Katalog Produk
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {items.map((item) => {
                const matchedVariant = item.product.variants?.find(
                  (v) => v.sku === item.sku
                )
                const maxStock = matchedVariant?.stock ?? item.product.stock
                const isAtMax = item.quantity >= maxStock

                return (
                  <li key={item.sku} className="py-4 first:pt-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.product.metadata.nie_akd_akl && (
                            <span className="rounded bg-[#EEF5FC] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#014EA2]">
                              {item.product.metadata.nie_akd_akl}
                            </span>
                          )}
                          <span className="text-[11px] font-medium text-slate-500">
                            {item.product.metadata.kemasan_unit}
                          </span>
                        </div>

                        <Link
                          href={`/produk/${item.product.slug}`}
                          onClick={closeDrawer}
                          className="mt-1 block text-sm font-bold text-[#01244D] hover:text-[#014EA2] line-clamp-2"
                        >
                          {item.product.title}
                        </Link>

                        {item.variantLabel && (
                          <p className="mt-0.5 text-xs font-medium text-slate-600">
                            Varian: {item.variantLabel}
                          </p>
                        )}

                        <p className="mt-1 font-mono text-xs tabular-nums text-slate-500">
                          {formatRupiah(item.unitPrice)} / unit
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.sku)}
                        aria-label={`Hapus ${item.product.shortName}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-[#DD0E1A] transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex items-center rounded-lg border border-slate-300 bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.sku, item.quantity - 1)
                          }
                          aria-label={`Kurangi jumlah ${item.product.shortName}`}
                          className="flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[36px] text-center font-mono text-sm font-bold tabular-nums text-[#01244D]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={isAtMax}
                          onClick={() =>
                            updateQuantity(item.sku, item.quantity + 1)
                          }
                          aria-label={`Tambah jumlah ${item.product.shortName}`}
                          className="flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-sm font-extrabold tabular-nums text-[#014EA2]">
                          {formatRupiah(item.unitPrice * item.quantity)}
                        </p>
                        {isAtMax && (
                          <p className="text-[11px] font-medium text-[#B45309]">
                            Maks. stok ({maxStock})
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-[#F8FAFC] px-5 py-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-600">
                Subtotal ({totalItems} item)
              </span>
              <span className="font-mono text-xl font-extrabold tabular-nums text-[#01244D]">
                {formatRupiah(subtotal)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#048987]" />
              <span>Ongkir & metode pembayaran dipilih di halaman berikutnya.</span>
            </div>

            <div className="space-y-2 pt-1">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#014EA2] px-5 py-3 text-sm font-bold text-white hover:bg-[#01244D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2] focus-visible:ring-offset-2"
              >
                Lanjut ke Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={closeDrawer}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Lanjut Belanja
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}

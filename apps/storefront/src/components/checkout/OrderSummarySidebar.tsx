"use client"

import { useEffect, useState, type ReactNode } from "react"
import { ArrowRight, Check, Coins, Loader2, ShieldCheck, Tag, X } from "lucide-react"
import type { PromotionPublicItem } from "@interdispo/shared-types"
import type { CartItem } from "@/context/CartContext"
import type { BiteshipRateOption, PaymentChannel } from "@/lib/api/types"
import { formatRupiah } from "@/lib/data/format"
import { cartLineKey } from "@/lib/cart/cart-line"
import { CheckoutPaymentSelector } from "./CheckoutPaymentSelector"
import type { AppliedPromo, AvailablePromoOption } from "./useCheckoutForm"

export interface OrderSummarySidebarProps {
  items: CartItem[]
  subtotal: number
  selectedRate: BiteshipRateOption | null
  shippingFee: number
  insuranceFee: number
  grandTotal: number
  promoCodeInput: string
  availablePromotions?: AvailablePromoOption[]
  appliedPromo: AppliedPromo | null
  isCheckingPromo: boolean
  promoError: string | null
  isSubmitting: boolean
  selectedPaymentChannel: PaymentChannel
  onSelectPaymentChannel: (channel: PaymentChannel) => void
  onPromoInputChange: (value: string) => void
  onApplyPromo: (code?: string) => void
  onRemovePromo: () => void
  /** Poin Dispo card rendered under the promo card, and the discount it applies. */
  pointsCard?: ReactNode
  pointsDiscount?: number
}

function formatPromoChipLabel(promo: PromotionPublicItem): string {
  const { type, value } = promo.application_method
  return type === "percentage" ? `-${value}%` : `-${formatRupiah(value)}`
}

/**
 * Sticky checkout sidebar containing voucher promotion card, line items, cost breakdown, and submit CTA.
 */
export function OrderSummarySidebar({
  items,
  subtotal,
  selectedRate,
  shippingFee,
  insuranceFee,
  grandTotal,
  promoCodeInput,
  appliedPromo,
  isCheckingPromo,
  promoError,
  isSubmitting,
  selectedPaymentChannel,
  onSelectPaymentChannel,
  onPromoInputChange,
  onApplyPromo,
  onRemovePromo,
  pointsCard,
  pointsDiscount = 0,
}: OrderSummarySidebarProps) {
  const [livePromotions, setLivePromotions] = useState<AvailablePromoOption[]>([])

  useEffect(() => {
    let cancelled = false
    fetch("/api/store/interdispo/promotions", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return []
        const data = (await res.json()) as { promotions?: PromotionPublicItem[] }
        return Array.isArray(data.promotions) ? data.promotions : []
      })
      .then((promos) => {
        if (cancelled) return
        setLivePromotions(
          promos
            .filter((p) => p.is_active)
            .map((p) => ({
              code: p.code,
              title: p.title,
              discountLabel: formatPromoChipLabel(p),
            }))
        )
      })
      .catch(() => {
        if (!cancelled) setLivePromotions([])
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <aside className="lg:sticky lg:top-24 lg:col-span-5 space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-3">
          <Tag className="h-4 w-4 text-[#014EA2]" />
          <h3 className="text-sm font-bold text-[#01244D]">
            Voucher &amp; Promo Diskon
          </h3>
        </div>

        {appliedPromo ? (
          <div className="flex items-center justify-between rounded-xl bg-[#F0FBFB] border border-[#048987]/30 p-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#048987] text-white">
                <Check className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="font-bold text-[#01244D]">{appliedPromo.title}</p>
                <p className="font-mono text-[11px] text-[#048987]">
                  Kode: {appliedPromo.code} (-{formatRupiah(appliedPromo.discountAmount)})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRemovePromo}
              className="p-1 text-slate-400 hover:text-[#DD0E1A] transition-colors"
              title="Hapus Promo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={promoCodeInput}
                onChange={(e) => onPromoInputChange(e.target.value.toUpperCase())}
                placeholder="Masukkan kode promo"
                className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-semibold uppercase text-slate-900 placeholder:normal-case placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#014EA2]"
              />
              <button
                type="button"
                disabled={isCheckingPromo}
                onClick={() => onApplyPromo()}
                className="min-h-[42px] px-4 rounded-lg bg-[#014EA2] text-xs font-bold text-white hover:bg-[#01244D] transition-colors disabled:opacity-60"
              >
                {isCheckingPromo ? "Mengecek..." : "Terapkan"}
              </button>
            </div>

            {promoError && (
              <p className="text-xs font-medium text-[#DD0E1A]">{promoError}</p>
            )}

            {livePromotions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-500">Tersedia:</span>
                {livePromotions.map((promo) => (
                  <button
                    key={promo.code}
                    type="button"
                    onClick={() => onApplyPromo(promo.code)}
                    className="rounded-md border border-dashed border-[#014EA2]/40 bg-[#EEF5FC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#014EA2] hover:bg-[#014EA2] hover:text-white transition-colors"
                  >
                    {promo.code} ({promo.discountLabel})
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <CheckoutPaymentSelector
        selected={selectedPaymentChannel}
        onSelect={onSelectPaymentChannel}
      />

      {pointsCard}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="border-b border-slate-200 pb-3 text-lg font-bold text-[#01244D]">
          Ringkasan Pesanan
        </h2>

        <ul className="divide-y divide-slate-100 py-3 max-h-72 overflow-y-auto">
          {items.map((item) => (
            <li
              key={cartLineKey(item)}
              className="flex items-start justify-between gap-3 py-2.5 first:pt-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#01244D] line-clamp-2">
                  {item.product.shortName}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                  <span>{item.quantity}x</span>
                  {item.variantLabel && <span>• {item.variantLabel}</span>}
                  {item.product.metadata.nie_akd_akl && (
                    <span className="font-mono text-[10px] text-[#014EA2]">
                      {item.product.metadata.nie_akd_akl}
                    </span>
                  )}
                </div>
              </div>
              <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-slate-900">
                {formatRupiah(item.unitPrice * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <div className="space-y-2.5 border-t border-slate-200 pt-4 text-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span>Subtotal Produk</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {formatRupiah(subtotal)}
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-600">
            <span>
              {selectedRate
                ? `Ongkir (${selectedRate.courier_name} ${selectedRate.service_name})`
                : "Ongkir (Pilih kurir)"}
            </span>
            {shippingFee === 0 ? (
              <span className="font-mono font-bold text-[#15803D]">GRATIS</span>
            ) : (
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {formatRupiah(shippingFee)}
              </span>
            )}
          </div>

          {insuranceFee > 0 && (
            <div className="flex items-center justify-between text-slate-600">
              <span>Asuransi Pengiriman</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {formatRupiah(insuranceFee)}
              </span>
            </div>
          )}

          {appliedPromo && (
            <div className="flex items-center justify-between text-[#048987] font-semibold">
              <span className="flex items-center gap-1">
                <Tag className="h-3.5 w-3.5" />
                Diskon Promo ({appliedPromo.code})
              </span>
              <span className="font-mono font-bold tabular-nums">
                -{formatRupiah(appliedPromo.discountAmount)}
              </span>
            </div>
          )}

          {pointsDiscount > 0 && (
            <div className="flex items-center justify-between text-amber-700 font-semibold">
              <span className="flex items-center gap-1">
                <Coins className="h-3.5 w-3.5" />
                Potongan Poin
              </span>
              <span className="font-mono font-bold tabular-nums">-{formatRupiah(pointsDiscount)}</span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-base font-bold text-[#01244D]">
              Total Bayar
            </span>
            <span className="font-mono text-2xl font-extrabold tabular-nums text-[#014EA2]">
              {formatRupiah(grandTotal)}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-5 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#014EA2] px-5 py-3 text-sm font-bold text-white hover:bg-[#01244D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#014EA2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses Pesanan &amp; Pembayaran...
            </>
          ) : (
            <>
              Bayar Sekarang
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        <p className="mt-3 flex items-start gap-2 text-xs text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#048987]" />
          <span>
            Stok langsung kami amankan. Nomor VA atau kode QRIS tampil di halaman berikutnya, dan metode pembayaran masih bisa diganti.
          </span>
        </p>
      </div>
    </aside>
  )
}

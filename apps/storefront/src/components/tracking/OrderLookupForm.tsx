"use client"

import React from "react"
import { AlertCircle, ArrowRight, Search } from "lucide-react"

export interface OrderLookupFormProps {
  orderInput: string
  contactInput: string
  isLoading: boolean
  errorMessage: string | null
  pendingOrder?: { displayId: string; customerPhone: string } | null
  onOrderInputChange: (value: string) => void
  onContactInputChange: (value: string) => void
  onQuickLookup: (displayId: string, contact: string) => void
  onSubmit: (e: React.FormEvent) => void
}

export function OrderLookupForm({
  orderInput,
  contactInput,
  isLoading,
  errorMessage,
  pendingOrder,
  onOrderInputChange,
  onContactInputChange,
  onQuickLookup,
  onSubmit,
}: OrderLookupFormProps) {
  return (
    <div className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="order-id-input"
              className="block text-xs font-bold text-[#01244D] mb-1.5"
            >
              Nomor Pesanan <span className="text-[#DD0E1A]">*</span>
            </label>
            <input
              id="order-id-input"
              type="text"
              value={orderInput}
              onChange={(e) => onOrderInputChange(e.target.value)}
              placeholder="Contoh: IDP-20261126-8842"
              aria-invalid={Boolean(errorMessage)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#014EA2] focus:ring-2 focus:ring-[#014EA2]/20"
            />
          </div>

          <div>
            <label
              htmlFor="contact-input"
              className="block text-xs font-bold text-[#01244D] mb-1.5"
            >
              No. WhatsApp atau Email{" "}
              <span className="font-normal text-slate-500">(Opsional)</span>
            </label>
            <input
              id="contact-input"
              type="text"
              value={contactInput}
              onChange={(e) => onContactInputChange(e.target.value)}
              placeholder="0812xxxx atau nama@email.com"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#014EA2] focus:ring-2 focus:ring-[#014EA2]/20"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Coba cepat:</span>
            {pendingOrder && (
              <button
                type="button"
                onClick={() =>
                  onQuickLookup(pendingOrder.displayId, pendingOrder.customerPhone)
                }
                className="min-h-[36px] px-2.5 py-1 rounded-md bg-[#ECFDF5] border border-[#15803D]/30 text-[#15803D] font-mono tabular-nums font-bold hover:bg-[#15803D] hover:text-white transition-colors cursor-pointer"
              >
                Pesanan Saya: {pendingOrder.displayId}
              </button>
            )}
            <button
              type="button"
              onClick={() => onQuickLookup("IDP-20261126-8842", "081288004422")}
              className="min-h-[36px] px-2.5 py-1 rounded-md bg-[#EEF5FC] border border-[#014EA2]/30 text-[#014EA2] font-mono tabular-nums font-bold hover:bg-[#014EA2] hover:text-white transition-colors cursor-pointer"
            >
              Demo: IDP-20261126-8842
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#014EA2] text-white text-sm font-bold hover:bg-[#01244D] transition-colors shrink-0 disabled:opacity-60 cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{isLoading ? "Mencari..." : "Lacak Pesanan"}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#DD0E1A]" />
          <p>{errorMessage}</p>
        </div>
      )}
    </div>
  )
}

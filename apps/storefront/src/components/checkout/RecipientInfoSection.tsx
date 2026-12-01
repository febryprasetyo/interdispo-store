"use client"

import { User } from "lucide-react"
import type { CheckoutFormErrors } from "./useCheckoutForm"

export interface RecipientInfoSectionProps {
  customerName: string
  customerPhone: string
  customerEmail: string
  errors: CheckoutFormErrors
  onChangeName: (value: string) => void
  onChangePhone: (value: string) => void
  onChangeEmail: (value: string) => void
}

/**
 * Step 1 checkout section: recipient name, active WhatsApp number, and invoice email.
 */
export function RecipientInfoSection({
  customerName,
  customerPhone,
  customerEmail,
  errors,
  onChangeName,
  onChangePhone,
  onChangeEmail,
}: RecipientInfoSectionProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#014EA2] font-mono text-xs font-bold text-white">
          1
        </span>
        <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[#01244D]">
          <User className="h-4 w-4 text-[#014EA2]" />
          Data Penerima
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="checkout-name"
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            Nama Lengkap Penerima <span className="text-[#DD0E1A]">*</span>
          </label>
          <input
            id="checkout-name"
            type="text"
            required
            value={customerName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="Contoh: dr. Nadia Kusuma"
            aria-invalid={Boolean(errors.customerName)}
            aria-describedby={
              errors.customerName ? "checkout-name-err" : undefined
            }
            className={`min-h-[44px] w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#014EA2] ${
              errors.customerName
                ? "border-[#DD0E1A] bg-red-50/40"
                : "border-slate-300 bg-white"
            }`}
          />
          {errors.customerName && (
            <p
              id="checkout-name-err"
              className="mt-1 text-xs font-medium text-[#DD0E1A]"
            >
              {errors.customerName}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="checkout-phone"
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            No. WhatsApp Aktif <span className="text-[#DD0E1A]">*</span>
          </label>
          <input
            id="checkout-phone"
            type="tel"
            required
            value={customerPhone}
            onChange={(e) => onChangePhone(e.target.value)}
            placeholder="0812-3456-7890"
            aria-invalid={Boolean(errors.customerPhone)}
            aria-describedby={
              errors.customerPhone ? "checkout-phone-err" : undefined
            }
            className={`min-h-[44px] w-full rounded-lg border px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#014EA2] ${
              errors.customerPhone
                ? "border-[#DD0E1A] bg-red-50/40"
                : "border-slate-300 bg-white"
            }`}
          />
          {errors.customerPhone && (
            <p
              id="checkout-phone-err"
              className="mt-1 text-xs font-medium text-[#DD0E1A]"
            >
              {errors.customerPhone}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="checkout-email"
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            Email (Invoice &amp; Link Bayar){" "}
            <span className="text-[#DD0E1A]">*</span>
          </label>
          <input
            id="checkout-email"
            type="email"
            required
            value={customerEmail}
            onChange={(e) => onChangeEmail(e.target.value)}
            placeholder="nama@email.com"
            aria-invalid={Boolean(errors.customerEmail)}
            aria-describedby={
              errors.customerEmail ? "checkout-email-err" : undefined
            }
            className={`min-h-[44px] w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#014EA2] ${
              errors.customerEmail
                ? "border-[#DD0E1A] bg-red-50/40"
                : "border-slate-300 bg-white"
            }`}
          />
          {errors.customerEmail && (
            <p
              id="checkout-email-err"
              className="mt-1 text-xs font-medium text-[#DD0E1A]"
            >
              {errors.customerEmail}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

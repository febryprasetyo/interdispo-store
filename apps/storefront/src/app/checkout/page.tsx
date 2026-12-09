"use client"

import { useState } from "react"
import Link from "next/link"
import { AlertCircle, AlertTriangle, ArrowRight, Package, ShoppingBag } from "lucide-react"
import { Breadcrumb, EmptyStateCard } from "@/components/ui"
import { CheckoutShippingSelector } from "@/components/checkout/CheckoutShippingSelector"
import { useCheckoutForm } from "@/components/checkout/useCheckoutForm"
import { RecipientInfoSection } from "@/components/checkout/RecipientInfoSection"
import { ShippingAddressSection } from "@/components/checkout/ShippingAddressSection"
import { CheckoutAddressSummaryCard } from "@/components/checkout/CheckoutAddressSummaryCard"
import { CheckoutAddressModal } from "@/components/checkout/CheckoutAddressModal"
import { MobileStickyCheckoutBar } from "@/components/checkout/MobileStickyCheckoutBar"
import { UnboxingPolicySection } from "@/components/checkout/UnboxingPolicySection"
import { OrderSummarySidebar } from "@/components/checkout/OrderSummarySidebar"
import { PointsRedeemCard } from "@/components/checkout/PointsRedeemCard"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { useAuth } from "@/context/AuthContext"
import { PinpointMapModal } from "@/components/checkout/PinpointMapModal"

export default function CheckoutPage() {
  const form = useCheckoutForm()
  const { updateAddress } = useAuth()
  const { policies } = useStoreSettings()
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false)
  const [isManualEditOpen, setIsManualEditOpen] = useState(false)

  const selectedSavedAddress =
    form.savedAddresses.find((a) => a.id === form.selectedSavedAddressId) ??
    form.savedAddresses.find((a) => a.isDefault) ??
    form.savedAddresses[0] ??
    null

  const showCompactAddress = form.isLoggedIn && !isManualEditOpen

  const totalSavings =
    (form.appliedPromo?.discountAmount ?? 0) +
    (form.pointsRedeem.pointsDiscount ?? 0) +
    (form.isFreeShippingEligible && form.selectedRate && !form.selectedRate.is_instant
      ? form.selectedRate.price
      : 0)

  return (
    <div className="mx-auto max-w-[1536px] px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-12">
      <Breadcrumb
        items={[{ label: "Beranda", href: "/" }, { label: "Checkout" }]}
        className="mb-5"
      />

      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#01244D]">
          Checkout Pesanan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Lengkapi alamat dan pilih kurir. Metode pembayaran dipilih di langkah berikutnya.
        </p>
      </div>

      {form.hasActivePendingOrder &&
        form.pendingOrder &&
        !form.dismissPendingNotice && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-[#F59E0B]/50 bg-[#FFFBEB] p-4 sm:p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
                <div className="text-sm">
                  <p className="font-bold text-[#01244D]">
                    Anda masih memiliki pesanan menunggu pembayaran:{" "}
                    <span className="font-mono text-[#014EA2]">
                      #{form.pendingOrder.displayId}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-700">
                    Lanjutkan pembayaran pesanan ini di halaman pembayaran atau buat pesanan baru.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/checkout/payment/${encodeURIComponent(form.pendingOrder.displayId)}?token=${encodeURIComponent(form.pendingOrder.guestToken)}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#014EA2] px-4 py-2 text-xs font-bold text-white hover:bg-[#01244D] transition-colors"
                >
                  Lanjutkan Pembayaran
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    if (form.items.length === 0) {
                      form.clearPendingOrder()
                    } else {
                      form.setDismissPendingNotice(true)
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  {form.items.length === 0
                    ? "Tutup Pemberitahuan"
                    : "Lanjut Buat Pesanan Baru"}
                </button>
              </div>
            </div>
          </div>
        )}

      {form.isInitializing ? (
        <div
          aria-busy="true"
          aria-label="Memuat halaman checkout"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="space-y-4 lg:col-span-7">
            <div className="h-32 rounded-2xl border border-slate-200 bg-white animate-pulse" />
            <div className="h-40 rounded-2xl border border-slate-200 bg-white animate-pulse" />
            <div className="h-24 rounded-2xl border border-slate-200 bg-white animate-pulse" />
          </div>
          <div className="space-y-4 lg:col-span-5">
            <div className="h-28 rounded-2xl border border-slate-200 bg-white animate-pulse" />
            <div className="h-64 rounded-2xl border border-slate-200 bg-white animate-pulse" />
          </div>
        </div>
      ) : form.items.length === 0 && form.isSubmitting ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#014EA2] border-t-transparent" />
          <p className="mt-4 text-sm font-bold text-[#01244D]">
            Pesanan berhasil dibuat
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Mengalihkan ke halaman pembayaran...
          </p>
        </div>
      ) : form.items.length === 0 ? (
        <EmptyStateCard
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Keranjang Belanja Masih Kosong"
          description="Tambahkan produk ke keranjang dulu sebelum checkout."
          actions={
            <>
              <Link
                href="/katalog"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#014EA2] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#01244D] transition-colors"
              >
                Belanja di Katalog
                <ArrowRight className="h-4 w-4" />
              </Link>
              {form.hasActivePendingOrder && form.pendingOrder && (
                <Link
                  href={`/checkout/payment/${encodeURIComponent(form.pendingOrder.displayId)}?token=${encodeURIComponent(form.pendingOrder.guestToken)}`}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#014EA2] bg-white px-5 py-2.5 text-sm font-bold text-[#014EA2] hover:bg-[#EEF5FC] transition-colors"
                >
                  Lanjutkan Bayar #{form.pendingOrder.displayId}
                </Link>
              )}
            </>
          }
        />
      ) : (
        <form
          onSubmit={form.handleSubmit}
          noValidate
          className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
          <div className="space-y-4 sm:space-y-6 lg:col-span-7">
            {showCompactAddress ? (
              <CheckoutAddressSummaryCard
                selectedAddress={selectedSavedAddress}
                customerName={form.customerName}
                customerPhone={form.customerPhone}
                customerEmail={form.customerEmail}
                selectedArea={form.selectedArea}
                streetAddress={form.streetAddress}
                postalCode={form.postalCode}
                orderNote={form.orderNote}
                isPinpointConfirmed={form.isPinpointConfirmed}
                selectedRate={form.selectedRate}
                errors={form.errors}
                onOpenAddressModal={() => setIsAddressModalOpen(true)}
                onOpenManualEdit={() => setIsManualEditOpen(true)}
                onOrderNoteChange={form.setOrderNote}
                onOpenPinpointModal={() => form.setIsPinpointModalOpen(true)}
              />
            ) : (
              <>
                {form.isLoggedIn ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsManualEditOpen(false)}
                      className="text-xs font-bold text-[#014EA2] hover:underline cursor-pointer"
                    >
                      Kembali ke Tampilan Ringkas
                    </button>
                  </div>
                ) : null}

                <RecipientInfoSection
                  customerName={form.customerName}
                  customerPhone={form.customerPhone}
                  customerEmail={form.customerEmail}
                  errors={form.errors}
                  onChangeName={(val) => {
                    form.setCustomerName(val)
                    form.clearFieldError("customerName")
                  }}
                  onChangePhone={(val) => {
                    form.setCustomerPhone(val)
                    form.clearFieldError("customerPhone")
                  }}
                  onChangeEmail={(val) => {
                    form.setCustomerEmail(val)
                    form.clearFieldError("customerEmail")
                  }}
                />

                <ShippingAddressSection
                  selectedArea={form.selectedArea}
                  streetAddress={form.streetAddress}
                  postalCode={form.postalCode}
                  orderNote={form.orderNote}
                  pinpointNote={form.pinpointNote}
                  isPinpointConfirmed={form.isPinpointConfirmed}
                  selectedRate={form.selectedRate ?? undefined}
                  errors={form.errors}
                  savedAddresses={form.savedAddresses}
                  selectedSavedAddressId={form.selectedSavedAddressId}
                  onSelectSavedAddress={form.applySavedAddress}
                  onSelectArea={form.handleSelectArea}
                  onStreetAddressChange={(val) => {
                    form.setStreetAddress(val)
                    form.clearFieldError("streetAddress")
                  }}
                  onPostalCodeChange={(val) => {
                    form.setPostalCode(val)
                    form.clearFieldError("postalCode")
                  }}
                  onOrderNoteChange={form.setOrderNote}
                  onOpenPinpointModal={() => form.setIsPinpointModalOpen(true)}
                />
              </>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="mb-3.5 flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#014EA2] font-mono text-xs font-bold text-white">
                  {showCompactAddress ? 2 : 3}
                </span>
                <h2 className="flex items-center gap-2 text-sm sm:text-lg font-bold text-[#01244D]">
                  <Package className="h-4 w-4 text-[#014EA2]" />
                  Kurir &amp; Asuransi Pengiriman
                </h2>
              </div>

              <CheckoutShippingSelector
                rates={form.rates}
                selectedRate={form.selectedRate}
                onSelectRate={(rate) => {
                  form.setSelectedRateKey(
                    `${rate.courier_code}-${rate.courier_service_code}`
                  )
                  form.clearFieldError("rate")
                }}
                insuranceEnabled={form.insuranceEnabled}
                onToggleInsurance={form.setInsuranceEnabled}
                isFreeShippingEligible={form.isFreeShippingEligible}
                areaLabel={
                  form.selectedArea
                    ? `${form.selectedArea.district}, ${form.selectedArea.city}`
                    : undefined
                }
                totalWeightGrams={form.totalWeightGrams}
                insuranceFeeAmount={form.effectiveInsuranceFee}
                isLoadingRates={form.isLoadingRates}
                ratesError={form.ratesError}
                shippingMode={form.shippingMode}
              />
              {form.errors.rate && (
                <p className="mt-2 text-xs font-medium text-[#DD0E1A]">
                  {form.errors.rate}
                </p>
              )}
            </section>

            <UnboxingPolicySection
              acceptedTerms={form.acceptedTerms}
              error={form.errors.acceptedTerms}
              onToggleAcceptedTerms={(checked) => {
                form.setAcceptedTerms(checked)
                form.clearFieldError("acceptedTerms")
              }}
            />

            {form.submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DD0E1A]" />
                <div>
                  <p className="font-bold">Checkout Belum Bisa Diproses</p>
                  <p className="mt-0.5 text-xs sm:text-sm">{form.submitError}</p>
                </div>
              </div>
            )}
          </div>

          <OrderSummarySidebar
            items={form.items}
            subtotal={form.subtotal}
            selectedRate={form.selectedRate}
            shippingFee={form.shippingFee}
            insuranceFee={form.insuranceFee}
            grandTotal={form.grandTotal}
            promoCodeInput={form.promoCodeInput}
            availablePromotions={form.availablePromotions}
            appliedPromo={form.appliedPromo}
            isCheckingPromo={form.isCheckingPromo}
            promoError={form.promoError}
            isSubmitting={form.isSubmitting}
            selectedPaymentChannel={form.selectedPaymentChannel}
            onSelectPaymentChannel={form.setSelectedPaymentChannel}
            onPromoInputChange={(val) => {
              form.setPromoCodeInput(val)
              if (form.promoError) form.setPromoError(null)
            }}
            onApplyPromo={form.handleApplyPromo}
            onRemovePromo={form.handleRemovePromo}
            pointsDiscount={form.pointsRedeem.pointsDiscount}
            pointsCard={
              <PointsRedeemCard
                isLoggedIn={form.isLoggedIn}
                label={policies.loyaltyPointsLabel}
                redeem={form.pointsRedeem}
              />
            }
          />
          <MobileStickyCheckoutBar
            grandTotal={form.grandTotal}
            totalSavings={totalSavings}
            isSubmitting={form.isSubmitting}
          />
        </form>
      )}

      <CheckoutAddressModal
        open={isAddressModalOpen}
        addresses={form.savedAddresses}
        selectedAddressId={form.selectedSavedAddressId}
        defaultRecipientName={form.customerName}
        defaultPhone={form.customerPhone}
        onClose={() => setIsAddressModalOpen(false)}
        onConfirmSelect={(addressId) => {
          form.applySavedAddress(addressId)
          setIsManualEditOpen(false)
        }}
      />

      <PinpointMapModal
        open={form.isPinpointModalOpen}
        selectedArea={form.selectedArea}
        pinpointNote={form.pinpointNote}
        onPinpointNoteChange={form.setPinpointNote}
        onClose={() => form.setIsPinpointModalOpen(false)}
        onConfirm={(lat, lng) => {
          if (form.selectedArea) {
            form.setSelectedArea({
              ...form.selectedArea,
              latitude: lat,
              longitude: lng,
            })
          }
          form.setIsPinpointConfirmed(true)
          form.setIsPinpointModalOpen(false)
          if (form.isLoggedIn && form.selectedSavedAddressId) {
            void updateAddress(form.selectedSavedAddressId, {
              latitude: lat,
              longitude: lng,
              pinpointNote: form.pinpointNote.trim() || null,
            })
          }
        }}
      />
    </div>
  )
}

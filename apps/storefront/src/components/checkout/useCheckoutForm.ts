"use client"

import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { useCart } from "@/context/CartContext"
import { formatRupiah } from "@/lib/data/format"
import { storefrontApi } from "@/lib/api/client"
import type { BiteshipAreaOption, BiteshipRateOption } from "@/lib/api/types"
import {
  FREE_SHIPPING_THRESHOLD,
  getEffectiveShippingFee,
  SHIPPING_INSURANCE_FEE,
} from "@/components/checkout/CheckoutShippingSelector"
import {
  DEFAULT_FALLBACK_AREA,
  DEFAULT_FALLBACK_RATES,
  type AppliedPromo,
  type AvailablePromoOption,
  type CheckoutFormErrors,
} from "./checkout-constants"

export type { AppliedPromo, AvailablePromoOption, CheckoutFormErrors }

/**
 * Manages 1-page checkout state, Biteship area/rate lookups, promo validation, and submission.
 */
export function useCheckoutForm() {
  const router = useRouter()
  const {
    items,
    subtotal,
    pendingOrder,
    createPendingOrder,
    updatePendingOrder,
    cancelAndRestoreCart,
  } = useCart()

  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")

  const [allAreas, setAllAreas] = useState<BiteshipAreaOption[]>([
    DEFAULT_FALLBACK_AREA,
  ])
  const [filteredAreas, setFilteredAreas] = useState<BiteshipAreaOption[]>([
    DEFAULT_FALLBACK_AREA,
  ])
  const [areaQuery, setAreaQuery] = useState(DEFAULT_FALLBACK_AREA.label)
  const [selectedArea, setSelectedArea] = useState<BiteshipAreaOption>(
    DEFAULT_FALLBACK_AREA
  )
  const [isAreaDropdownOpen, setIsAreaDropdownOpen] = useState(false)
  const [streetAddress, setStreetAddress] = useState("")
  const [postalCode, setPostalCode] = useState(DEFAULT_FALLBACK_AREA.postalCode)
  const [orderNote, setOrderNote] = useState("")
  const [pinpointNote, setPinpointNote] = useState("")
  const [isPinpointConfirmed, setIsPinpointConfirmed] = useState(false)
  const [isPinpointModalOpen, setIsPinpointModalOpen] = useState(false)

  const [rates, setRates] = useState<BiteshipRateOption[]>(
    DEFAULT_FALLBACK_RATES
  )
  const [selectedRateKey, setSelectedRateKey] = useState<string>("jne-reg")
  const selectedRate = useMemo(
    () =>
      rates.find(
        (r) => `${r.courier_code}-${r.courier_service_code}` === selectedRateKey
      ) ?? rates[0],
    [rates, selectedRateKey]
  )

  const [insuranceEnabled, setInsuranceEnabled] = useState(true)
  const [promoCodeInput, setPromoCodeInput] = useState("")
  const [availablePromotions, setAvailablePromotions] = useState<
    AvailablePromoOption[]
  >([
    { code: "DISPOHEMAT", title: "Diskon Produk Medis", discountLabel: "-Rp 15.000" },
    { code: "ONGKIR5RB", title: "Subsidi Ongkir", discountLabel: "-Rp 5.000" },
  ])
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null)
  const [isCheckingPromo, setIsCheckingPromo] = useState(false)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [errors, setErrors] = useState<CheckoutFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [dismissPendingNotice, setDismissPendingNotice] = useState(false)

  useEffect(() => {
    let cancelled = false
    storefrontApi
      .searchShippingAreas("")
      .then((areas) => {
        if (!cancelled && areas.length > 0) {
          setAllAreas(areas)
          setFilteredAreas(areas)
        }
      })
      .catch(() => {
        // Keep fallback area
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      const normalizedQuery =
        areaQuery.trim() === `${selectedArea.city} — ${selectedArea.district}`
          ? ""
          : areaQuery.trim()

      storefrontApi
        .searchShippingAreas(normalizedQuery)
        .then((areas) => {
          if (!cancelled) {
            setFilteredAreas(areas)
          }
        })
        .catch(() => {
          if (!cancelled) {
            const q = normalizedQuery.toLowerCase()
            if (!q) {
              setFilteredAreas(allAreas)
            } else {
              setFilteredAreas(
                allAreas.filter(
                  (a) =>
                    a.city.toLowerCase().includes(q) ||
                    a.district.toLowerCase().includes(q) ||
                    (a.province ?? "").toLowerCase().includes(q) ||
                    a.postalCode.includes(q)
                )
              )
            }
          }
        })
    }, 180)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [areaQuery, selectedArea.city, selectedArea.district, allAreas])

  useEffect(() => {
    let cancelled = false
    storefrontApi
      .getPromotions()
      .then((promos) => {
        if (!cancelled && promos.length > 0) {
          setAvailablePromotions(
            promos.map((p) => ({
              code: p.code,
              title: p.title,
              discountLabel:
                p.application_method.type === "percentage"
                  ? `-${p.application_method.value}%`
                  : `-${formatRupiah(p.application_method.value)}`,
            }))
          )
        }
      })
      .catch(() => {
        // Keep initial fallback promotions
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    storefrontApi
      .getShippingRates({ areaId: selectedArea.id, subtotal })
      .then((nextRates) => {
        if (!cancelled && nextRates.length > 0) {
          setRates(nextRates)
        }
      })
      .catch(() => {
        // Keep current rates as fallback
      })
    return () => {
      cancelled = true
    }
  }, [selectedArea.id, subtotal])

  const hasActivePendingOrder =
    pendingOrder !== null &&
    (pendingOrder.status === "awaiting_method" ||
      pendingOrder.status === "pending")

  const isFreeShippingEligible = subtotal >= FREE_SHIPPING_THRESHOLD
  const shippingFee = getEffectiveShippingFee(
    selectedRate,
    isFreeShippingEligible
  )
  const insuranceFee = insuranceEnabled ? SHIPPING_INSURANCE_FEE : 0
  const promoDiscount = appliedPromo?.discountAmount ?? 0
  const grandTotal = Math.max(
    0,
    subtotal + shippingFee + insuranceFee - promoDiscount
  )

  const clearFieldError = (field: keyof CheckoutFormErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const handleApplyPromo = async (codeToApply?: string) => {
    const raw = (codeToApply ?? promoCodeInput).trim().toUpperCase()
    if (!raw) {
      setPromoError("Masukkan kode promo terlebih dahulu.")
      return
    }

    setIsCheckingPromo(true)
    setPromoError(null)

    try {
      const res = await storefrontApi.validatePromotion({
        code: raw,
        subtotal,
        shipping_fee: shippingFee,
      })

      if (res.is_valid && res.promotion) {
        setAppliedPromo({
          code: res.promotion.code,
          title: res.promotion.title,
          discountAmount: res.discount_amount,
        })
        setPromoError(null)
        setPromoCodeInput("")
      } else {
        setPromoError(
          res.message || "Kode promo tidak valid atau kuota telah habis."
        )
      }
    } catch {
      setPromoError("Gagal memvalidasi promo. Silakan coba kembali.")
    } finally {
      setIsCheckingPromo(false)
    }
  }

  const handleRemovePromo = () => {
    setAppliedPromo(null)
    setPromoError(null)
  }

  const handleSelectArea = (area: BiteshipAreaOption) => {
    setSelectedArea(area)
    setAreaQuery(`${area.city} — ${area.district}`)
    setPostalCode(area.postalCode)
    setIsAreaDropdownOpen(false)
    setErrors((prev) => ({ ...prev, area: undefined, postalCode: undefined }))
  }

  const validate = (): CheckoutFormErrors => {
    const next: CheckoutFormErrors = {}
    if (!customerName.trim() || customerName.trim().length < 2) {
      next.customerName = "Masukkan nama lengkap penerima."
    }
    const cleanPhone = customerPhone.replace(/\D/g, "")
    if (cleanPhone.length < 9) {
      next.customerPhone = "Masukkan nomor WhatsApp aktif (min. 9 digit)."
    }
    if (!customerEmail.trim() || !customerEmail.includes("@")) {
      next.customerEmail = "Masukkan alamat email yang valid untuk invoice."
    }
    if (!selectedArea) {
      next.area = "Pilih kecamatan / kota pengiriman."
    }
    if (!streetAddress.trim() || streetAddress.trim().length < 8) {
      next.streetAddress =
        "Masukkan alamat lengkap jalan, nomor rumah, dan patokan."
    }
    if (!postalCode.trim() || postalCode.trim().length < 5) {
      next.postalCode = "Kode pos wajib 5 digit."
    }
    if (!selectedRate) {
      next.rate = "Pilih salah satu layanan kurir."
    }
    if (!acceptedTerms) {
      next.acceptedTerms =
        "Anda wajib menyetujui syarat & kebijakan video unboxing paket."
    }
    return next
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmitting || items.length === 0) return

    const validationErrors = validate()
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    const provincePart = selectedArea.province ? `, ${selectedArea.province}` : ""
    const fullAddress = `${streetAddress.trim()}, ${selectedArea.district}, ${selectedArea.city}${provincePart} ${postalCode.trim()}${
      orderNote.trim() ? ` (Catatan: ${orderNote.trim()})` : ""
    }`

    try {
      const checkoutRes = await storefrontApi.completeCheckout({
        cart_id: `cart_${Date.now()}`,
        shipping_insurance: insuranceEnabled,
        accepted_terms: true,
        subtotal,
        shipping_fee: shippingFee,
        insurance_fee: insuranceFee,
      })

      createPendingOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        shippingAddress: fullAddress,
        courierName: selectedRate.courier_name,
        serviceName: selectedRate.service_name,
        shippingFee,
        insuranceFee,
        items,
        subtotal,
      })

      updatePendingOrder({
        displayId: checkoutRes.display_id,
        expiresAt: checkoutRes.expires_at,
        grossAmount: checkoutRes.gross_amount,
        status: checkoutRes.status,
      })

      router.replace(
        checkoutRes.payment_page_url ||
          `/checkout/payment/${checkoutRes.display_id}`
      )
    } catch {
      const order = createPendingOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        shippingAddress: fullAddress,
        courierName: selectedRate.courier_name,
        serviceName: selectedRate.service_name,
        shippingFee,
        insuranceFee,
        items,
        subtotal,
      })
      router.replace(`/checkout/payment/${order.displayId}`)
    }
  }

  return {
    items,
    subtotal,
    pendingOrder,
    cancelAndRestoreCart,
    hasActivePendingOrder,
    dismissPendingNotice,
    setDismissPendingNotice,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    customerEmail,
    setCustomerEmail,
    allAreas,
    filteredAreas,
    areaQuery,
    setAreaQuery,
    selectedArea,
    isAreaDropdownOpen,
    setIsAreaDropdownOpen,
    streetAddress,
    setStreetAddress,
    postalCode,
    setPostalCode,
    orderNote,
    setOrderNote,
    pinpointNote,
    setPinpointNote,
    isPinpointConfirmed,
    setIsPinpointConfirmed,
    isPinpointModalOpen,
    setIsPinpointModalOpen,
    rates,
    selectedRate,
    setSelectedRateKey,
    insuranceEnabled,
    setInsuranceEnabled,
    isFreeShippingEligible,
    shippingFee,
    insuranceFee,
    promoCodeInput,
    setPromoCodeInput,
    availablePromotions,
    appliedPromo,
    isCheckingPromo,
    promoError,
    setPromoError,
    grandTotal,
    acceptedTerms,
    setAcceptedTerms,
    errors,
    clearFieldError,
    isSubmitting,
    handleApplyPromo,
    handleRemovePromo,
    handleSelectArea,
    handleSubmit,
  }
}

"use client"

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import type { ProviderMode } from "@interdispo/shared-types"
import { useCart } from "@/context/CartContext"
import { useAuth } from "@/context/AuthContext"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { storefrontApi } from "@/lib/api/client"
import type { BiteshipAreaOption, BiteshipRateOption, PaymentChannel } from "@/lib/api/types"
import { getEffectiveShippingFee } from "@/components/checkout/CheckoutShippingSelector"
import type {
  AppliedPromo,
  AvailablePromoOption,
  CheckoutFormErrors,
} from "./checkout-constants"
import {
  chargeGuestOrderPayment,
  createIdempotencyKey,
  fetchActivePromotionsApi,
  fetchShippingAreasApi,
  fetchShippingRatesApi,
  submitAuthoritativeCheckout,
} from "./checkout-api"

export type { AppliedPromo, AvailablePromoOption, CheckoutFormErrors }

/**
 * Manages 1-page checkout state, live Biteship area/rate lookups, promo validation, and authoritative submission.
 */
export function useCheckoutForm() {
  const router = useRouter()
  const { user, addresses } = useAuth()
  const { businessRules } = useStoreSettings()
  const {
    items,
    subtotal,
    clearCart,
    pendingOrder,
    setPendingOrderPointer,
    clearPendingOrder,
  } = useCart()

  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")

  const [allAreas, setAllAreas] = useState<BiteshipAreaOption[]>([])
  const [filteredAreas, setFilteredAreas] = useState<BiteshipAreaOption[]>([])
  const [areaQuery, setAreaQuery] = useState("")
  const [selectedArea, setSelectedArea] = useState<BiteshipAreaOption | null>(null)
  const [isAreaDropdownOpen, setIsAreaDropdownOpen] = useState(false)
  const [streetAddress, setStreetAddress] = useState("")
  const [postalCode, setPostalCode] = useState("")
  const [orderNote, setOrderNote] = useState("")
  const [pinpointNote, setPinpointNote] = useState("")
  const [isPinpointConfirmed, setIsPinpointConfirmed] = useState(false)
  const [isPinpointModalOpen, setIsPinpointModalOpen] = useState(false)

  const [rates, setRates] = useState<BiteshipRateOption[]>([])
  const [isLoadingRates, setIsLoadingRates] = useState(false)
  const [ratesError, setRatesError] = useState<string | null>(null)
  const [shippingMode, setShippingMode] = useState<ProviderMode | undefined>(undefined)
  const [liveFreeThreshold, setLiveFreeThreshold] = useState<number | null>(null)
  const [liveInsuranceFee, setLiveInsuranceFee] = useState<number | null>(null)
  const [selectedRateKey, setSelectedRateKey] = useState<string>("")

  const selectedRate = useMemo(
    () =>
      rates.find(
        (r) => `${r.courier_code}-${r.courier_service_code}` === selectedRateKey
      ) ??
      rates[0] ??
      null,
    [rates, selectedRateKey]
  )

  const [insuranceEnabled, setInsuranceEnabled] = useState(true)
  const [selectedPaymentChannel, setSelectedPaymentChannel] = useState<PaymentChannel>("qris")
  const [promoCodeInput, setPromoCodeInput] = useState("")
  const [availablePromotions, setAvailablePromotions] = useState<AvailablePromoOption[]>([])
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null)
  const [isCheckingPromo, setIsCheckingPromo] = useState(false)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [errors, setErrors] = useState<CheckoutFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [dismissPendingNotice, setDismissPendingNotice] = useState(false)

  const idempotencyKeyRef = useRef<string>(createIdempotencyKey())
  const hasAutofilledAuthRef = useRef(false)
  const hasAutofilledAreaRef = useRef(false)
  const cartSignature = useMemo(
    () => items.map((i) => `${i.sku}:${i.quantity}`).join("|"),
    [items]
  )

  useEffect(() => {
    idempotencyKeyRef.current = createIdempotencyKey()
  }, [cartSignature])

  const totalWeightGrams = useMemo(
    () =>
      items.reduce((sum, item) => {
        const unitWeight =
          typeof item.product.weightGrams === "number" && item.product.weightGrams > 0
            ? item.product.weightGrams
            : 250
        return sum + unitWeight * item.quantity
      }, 0),
    [items]
  )

  useEffect(() => {
    let cancelled = false
    fetchShippingAreasApi()
      .then((data) => {
        if (cancelled || !data) return
        const areas = Array.isArray(data.areas) ? data.areas : []
        if (data.shippingMode) setShippingMode(data.shippingMode)
        if (areas.length > 0) {
          setAllAreas(areas)
          setFilteredAreas(areas)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!user || hasAutofilledAuthRef.current) return
    hasAutofilledAuthRef.current = true
    const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0]
    setCustomerName((prev) => prev || defaultAddr?.recipientName || user.name || "")
    setCustomerPhone((prev) => prev || defaultAddr?.phone || user.phone || "")
    setCustomerEmail((prev) => prev || user.email || "")
    if (defaultAddr) {
      setStreetAddress((prev) => prev || defaultAddr.addressLine || "")
      setPostalCode((prev) => prev || defaultAddr.postalCode || "")
      if (defaultAddr.pinpointNote) {
        setPinpointNote((prev) => prev || defaultAddr.pinpointNote || "")
      }
      if (!selectedArea && defaultAddr.city && defaultAddr.district) {
        setAreaQuery((prev) => prev || `${defaultAddr.city} — ${defaultAddr.district}`)
      }
    }
  }, [user, addresses, selectedArea])

  useEffect(() => {
    if (hasAutofilledAreaRef.current || selectedArea || allAreas.length === 0) return
    const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0]
    if (!defaultAddr) return
    const matched =
      (defaultAddr.areaId && allAreas.find((a) => a.id === defaultAddr.areaId)) ||
      allAreas.find(
        (a) =>
          (defaultAddr.postalCode && a.postalCode === defaultAddr.postalCode) ||
          (defaultAddr.district &&
            a.district.toLowerCase() === defaultAddr.district.toLowerCase())
      )
    if (matched) {
      hasAutofilledAreaRef.current = true
      setSelectedArea(matched)
      setAreaQuery(`${matched.city} — ${matched.district}`)
      if (!postalCode) setPostalCode(matched.postalCode)
    }
  }, [addresses, allAreas, selectedArea, postalCode])

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      const selectedLabel = selectedArea
        ? `${selectedArea.city} — ${selectedArea.district}`
        : ""
      const normalizedQuery =
        areaQuery.trim() === selectedLabel ? "" : areaQuery.trim()

      fetchShippingAreasApi(normalizedQuery)
        .then((data) => {
          if (cancelled || !data) return
          if (data.shippingMode) setShippingMode(data.shippingMode)
          setFilteredAreas(Array.isArray(data.areas) ? data.areas : [])
        })
        .catch(() => {
          if (!cancelled) {
            const q = normalizedQuery.toLowerCase()
            setFilteredAreas(
              !q
                ? allAreas
                : allAreas.filter(
                    (a) =>
                      a.city.toLowerCase().includes(q) ||
                      a.district.toLowerCase().includes(q) ||
                      (a.province ?? "").toLowerCase().includes(q) ||
                      a.postalCode.includes(q)
                  )
            )
          }
        })
    }, 180)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [areaQuery, selectedArea, allAreas])

  useEffect(() => {
    let cancelled = false
    fetchActivePromotionsApi()
      .then((promos) => {
        if (!cancelled) setAvailablePromotions(promos)
      })
      .catch(() => {
        if (!cancelled) setAvailablePromotions([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!selectedArea) {
      setRates([])
      setRatesError(null)
      return
    }
    let cancelled = false
    setIsLoadingRates(true)
    setRatesError(null)

    fetchShippingRatesApi({
      areaId: selectedArea.id,
      destinationPostalCode: selectedArea.postalCode,
      destinationLatitude: selectedArea.latitude,
      destinationLongitude: selectedArea.longitude,
      weightGrams: totalWeightGrams,
      subtotal,
    })
      .then((data) => {
        if (cancelled) return
        const nextRates = Array.isArray(data.rates) ? data.rates : []
        setRates(nextRates)
        if (data.shippingMode) setShippingMode(data.shippingMode)
        if (typeof data.freeShippingThreshold === "number") {
          setLiveFreeThreshold(data.freeShippingThreshold)
        }
        if (typeof data.shippingInsuranceFee === "number") {
          setLiveInsuranceFee(data.shippingInsuranceFee)
        }
        if (nextRates.length > 0) {
          setSelectedRateKey((prev) => {
            const exists = nextRates.some(
              (r) => `${r.courier_code}-${r.courier_service_code}` === prev
            )
            return exists
              ? prev
              : `${nextRates[0].courier_code}-${nextRates[0].courier_service_code}`
          })
        } else {
          setSelectedRateKey("")
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setRates([])
          setRatesError(err.message)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRates(false)
      })

    return () => {
      cancelled = true
    }
  }, [selectedArea, subtotal, totalWeightGrams])

  const effectiveFreeThreshold = liveFreeThreshold ?? businessRules.freeShippingThreshold
  const effectiveInsuranceFee = liveInsuranceFee ?? businessRules.shippingInsuranceFee
  const isFreeShippingEligible =
    effectiveFreeThreshold <= 0 || subtotal >= effectiveFreeThreshold
  const shippingFee = getEffectiveShippingFee(selectedRate, isFreeShippingEligible)
  const insuranceFee = insuranceEnabled ? effectiveInsuranceFee : 0
  const promoDiscount = appliedPromo?.discountAmount ?? 0
  const grandTotal = Math.max(0, subtotal + shippingFee + insuranceFee - promoDiscount)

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
        setPromoError(res.message || "Kode promo tidak valid atau kuota telah habis.")
      }
    } catch (err) {
      setPromoError(
        err instanceof Error ? err.message : "Kode promo gagal diperiksa. Silakan coba lagi."
      )
    } finally {
      setIsCheckingPromo(false)
    }
  }

  const handleRemovePromo = () => {
    setAppliedPromo(null)
    setPromoError(null)
  }

  const handleSelectArea = (area: BiteshipAreaOption | null) => {
    setSelectedArea(area)
    setAreaQuery(area ? `${area.city} — ${area.district}` : "")
    setPostalCode(area ? area.postalCode : "")
    setIsAreaDropdownOpen(false)
    setErrors((prev) => ({ ...prev, area: undefined, postalCode: undefined, rate: undefined }))
  }

  const validate = (): CheckoutFormErrors => {
    const next: CheckoutFormErrors = {}
    if (!customerName.trim() || customerName.trim().length < 2) {
      next.customerName = "Masukkan nama lengkap penerima."
    }
    if (customerPhone.replace(/\D/g, "").length < 9) {
      next.customerPhone = "Masukkan nomor WhatsApp aktif (min. 9 digit)."
    }
    if (!customerEmail.trim() || !customerEmail.includes("@")) {
      next.customerEmail = "Masukkan alamat email yang valid untuk invoice."
    }
    if (!selectedArea) {
      next.area = "Pilih kecamatan / kota pengiriman."
    }
    if (!streetAddress.trim() || streetAddress.trim().length < 8) {
      next.streetAddress = "Masukkan alamat lengkap jalan, nomor rumah, dan patokan."
    }
    if (!postalCode.trim() || postalCode.trim().length < 5) {
      next.postalCode = "Kode pos wajib 5 digit."
    }
    if (!selectedRate) {
      next.rate = "Pilih salah satu layanan kurir."
    }
    if (!acceptedTerms) {
      next.acceptedTerms = "Anda wajib menyetujui syarat & kebijakan video unboxing paket."
    }
    return next
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmitting || items.length === 0) return

    const validationErrors = validate()
    setErrors(validationErrors)
    setSubmitError(null)
    if (Object.keys(validationErrors).length > 0 || !selectedArea || !selectedRate) {
      return
    }

    setIsSubmitting(true)
    let redirected = false
    try {
      const result = await submitAuthoritativeCheckout({
        items: items.map((item) => {
          const matchedVariant = item.product.variants?.find((v) => v.sku === item.sku)
          return {
            ...(matchedVariant?.id ? { variantId: matchedVariant.id } : {}),
            sku: item.sku,
            quantity: item.quantity,
          }
        }),
        customer: {
          name: customerName.trim(),
          phone: customerPhone.trim(),
          email: customerEmail.trim(),
        },
        shipping: {
          areaId: selectedArea.id, streetAddress: streetAddress.trim(), postalCode: postalCode.trim(),
          destinationLatitude: selectedArea.latitude, destinationLongitude: selectedArea.longitude,
          pinpointNote: pinpointNote.trim() || orderNote.trim() || undefined,
          courierCode: selectedRate.courier_code, courierServiceCode: selectedRate.courier_service_code,
          insuranceEnabled,
        },
        ...(appliedPromo?.code ? { promoCode: appliedPromo.code } : {}),
        acceptedTerms: true,
        idempotencyKey: idempotencyKeyRef.current,
      })

      if (!result.ok) {
        setSubmitError(result.error)
        return
      }

      setPendingOrderPointer({ displayId: result.data.displayId, guestToken: result.data.guestToken })
      await chargeGuestOrderPayment(result.data.displayId, result.data.guestToken, selectedPaymentChannel)
      redirected = true
      clearCart()
      router.replace(`/checkout/payment/${encodeURIComponent(result.data.displayId)}?token=${encodeURIComponent(result.data.guestToken)}`)
    } catch {
      setSubmitError("Gagal terhubung ke server checkout. Periksa koneksi Anda dan coba kembali.")
    } finally {
      if (!redirected) setIsSubmitting(false)
    }
  }

  return {
    items,
    subtotal,
    pendingOrder,
    clearPendingOrder,
    hasActivePendingOrder: pendingOrder !== null,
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
    setSelectedArea,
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
    isLoadingRates,
    ratesError,
    shippingMode,
    effectiveInsuranceFee,
    selectedRate,
    setSelectedRateKey,
    insuranceEnabled,
    setInsuranceEnabled,
    selectedPaymentChannel,
    setSelectedPaymentChannel,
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
    submitError,
    clearFieldError,
    isSubmitting,
    handleApplyPromo,
    handleRemovePromo,
    handleSelectArea,
    handleSubmit,
  }
}

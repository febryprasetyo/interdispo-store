"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { UserAddress, UserProfile } from "@/context/AuthContext"
import type { BiteshipAreaOption } from "@/lib/api/types"

export interface UseSavedAddressCheckoutParams {
  user: UserProfile | null
  addresses: UserAddress[]
  allAreas: BiteshipAreaOption[]
  selectedArea: BiteshipAreaOption | null
  postalCode: string
  setCustomerName: (value: string) => void
  setCustomerPhone: (value: string) => void
  setCustomerEmail: (value: string) => void
  setStreetAddress: (value: string) => void
  setPostalCode: (value: string) => void
  setPinpointNote: (value: string) => void
  setIsPinpointConfirmed: (value: boolean) => void
  setSelectedArea: (area: BiteshipAreaOption | null) => void
  setAreaQuery: (value: string) => void
  clearAddressErrors: () => void
}

function withSavedCoords(
  area: BiteshipAreaOption,
  addr: UserAddress
): BiteshipAreaOption {
  if (typeof addr.latitude === "number" && typeof addr.longitude === "number") {
    return { ...area, latitude: addr.latitude, longitude: addr.longitude }
  }
  return area
}

function resolveAreaFromAddress(
  addr: UserAddress,
  allAreas: BiteshipAreaOption[]
): BiteshipAreaOption | null {
  const matched =
    (addr.areaId && allAreas.find((a) => a.id === addr.areaId)) ||
    allAreas.find(
      (a) =>
        (addr.postalCode && a.postalCode === addr.postalCode) ||
        (addr.district && a.district.toLowerCase() === addr.district.toLowerCase())
    )
  if (matched) return withSavedCoords(matched, addr)

  if (addr.areaId && addr.city && addr.district && addr.postalCode) {
    return withSavedCoords(
      {
        id: addr.areaId,
        label: `${addr.city} — ${addr.district}`,
        city: addr.city,
        district: addr.district,
        province: addr.province,
        postalCode: addr.postalCode,
        instantAvailable: true,
      },
      addr
    )
  }
  return null
}

/**
 * Manages saved-address selection and autofill for logged-in customers on /checkout.
 */
export function useSavedAddressCheckout({
  user,
  addresses,
  allAreas,
  selectedArea,
  postalCode,
  setCustomerName,
  setCustomerPhone,
  setCustomerEmail,
  setStreetAddress,
  setPostalCode,
  setPinpointNote,
  setIsPinpointConfirmed,
  setSelectedArea,
  setAreaQuery,
  clearAddressErrors,
}: UseSavedAddressCheckoutParams) {
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState<string | null>(null)
  const hasAutofilledAuthRef = useRef(false)
  const hasAutofilledAddressRef = useRef(false)
  const hasAutofilledAreaRef = useRef(false)

  useEffect(() => {
    if (!user) {
      hasAutofilledAuthRef.current = false
      hasAutofilledAddressRef.current = false
      hasAutofilledAreaRef.current = false
      setSelectedSavedAddressId(null)
      return
    }
    if (!hasAutofilledAuthRef.current) {
      hasAutofilledAuthRef.current = true
      setCustomerName(user.name || "")
      setCustomerPhone(user.phone || "")
      setCustomerEmail(user.email || "")
    }

    if (hasAutofilledAddressRef.current || addresses.length === 0) return
    hasAutofilledAddressRef.current = true

    const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0]
    if (defaultAddr) {
      if (defaultAddr.recipientName) setCustomerName(defaultAddr.recipientName)
      if (defaultAddr.phone) setCustomerPhone(defaultAddr.phone)
      setSelectedSavedAddressId(defaultAddr.id)
      setStreetAddress(defaultAddr.addressLine || "")
      setPostalCode(defaultAddr.postalCode || "")
      if (defaultAddr.pinpointNote) {
        setPinpointNote(defaultAddr.pinpointNote)
      }
      setIsPinpointConfirmed(
        typeof defaultAddr.latitude === "number" && typeof defaultAddr.longitude === "number"
      )
      if (!selectedArea && defaultAddr.city && defaultAddr.district) {
        setAreaQuery(`${defaultAddr.city} — ${defaultAddr.district}`)
      }
      const snapshotArea = resolveAreaFromAddress(defaultAddr, allAreas)
      if (snapshotArea && !selectedArea) {
        hasAutofilledAreaRef.current = true
        setSelectedArea(snapshotArea)
        setAreaQuery(`${snapshotArea.city} — ${snapshotArea.district}`)
        if (!postalCode) setPostalCode(snapshotArea.postalCode)
      }
    }
  }, [
    user,
    addresses,
    allAreas,
    selectedArea,
    postalCode,
    setCustomerName,
    setCustomerPhone,
    setCustomerEmail,
    setStreetAddress,
    setPostalCode,
    setPinpointNote,
    setIsPinpointConfirmed,
    setSelectedArea,
    setAreaQuery,
  ])

  useEffect(() => {
    if (hasAutofilledAreaRef.current || selectedArea || allAreas.length === 0) return
    const targetAddr =
      (selectedSavedAddressId &&
        addresses.find((a) => a.id === selectedSavedAddressId)) ||
      addresses.find((a) => a.isDefault) ||
      addresses[0]
    if (!targetAddr) return

    const matched = resolveAreaFromAddress(targetAddr, allAreas)
    if (matched) {
      hasAutofilledAreaRef.current = true
      setSelectedArea(matched)
      setAreaQuery(`${matched.city} — ${matched.district}`)
      if (!postalCode) setPostalCode(matched.postalCode)
    }
  }, [
    addresses,
    allAreas,
    selectedArea,
    selectedSavedAddressId,
    postalCode,
    setSelectedArea,
    setAreaQuery,
    setPostalCode,
  ])

  const applySavedAddress = useCallback(
    (addressId: string | null) => {
      if (addressId === null) {
        setSelectedSavedAddressId(null)
        setStreetAddress("")
        setPostalCode("")
        setPinpointNote("")
        setIsPinpointConfirmed(false)
        setSelectedArea(null)
        setAreaQuery("")
        clearAddressErrors()
        return
      }

      const addr = addresses.find((a) => a.id === addressId)
      if (!addr) return

      setSelectedSavedAddressId(addr.id)
      if (addr.recipientName) setCustomerName(addr.recipientName)
      if (addr.phone) setCustomerPhone(addr.phone)
      setStreetAddress(addr.addressLine || "")
      setPostalCode(addr.postalCode || "")
      setPinpointNote(addr.pinpointNote || "")
      setIsPinpointConfirmed(
        typeof addr.latitude === "number" && typeof addr.longitude === "number"
      )

      const matched = resolveAreaFromAddress(addr, allAreas)
      setSelectedArea(matched)
      setAreaQuery(
        matched
          ? `${matched.city} — ${matched.district}`
          : addr.city && addr.district
            ? `${addr.city} — ${addr.district}`
            : ""
      )
      clearAddressErrors()
    },
    [
      addresses,
      allAreas,
      setCustomerName,
      setCustomerPhone,
      setStreetAddress,
      setPostalCode,
      setPinpointNote,
      setIsPinpointConfirmed,
      setSelectedArea,
      setAreaQuery,
      clearAddressErrors,
    ]
  )

  return {
    savedAddresses: user ? addresses : [],
    selectedSavedAddressId,
    applySavedAddress,
  }
}

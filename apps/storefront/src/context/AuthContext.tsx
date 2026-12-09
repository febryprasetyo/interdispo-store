"use client"

import React, { createContext, useContext, useEffect, useState, useCallback } from "react"
import type {
  CustomerAccountReturnsResponse,
  CustomerAddressRecord,
  CustomerEligibleReturnOrder,
  CustomerProfilePayload,
  ReturnClaimRecord,
} from "@interdispo/shared-types"
import {
  mapAccountOrder,
  mapAddressRecord,
  mapProfilePayload,
  splitName,
  type CustomerOrderItemSummary,
  type CustomerOrderSummary,
  type UserAddress,
  type UserProfile,
} from "@/components/account/auth-mappers"
import { flushCartBeforeLogout, requestCartReset } from "@/lib/cart/cart-reset"

export type {
  CustomerOrderItemSummary,
  CustomerOrderSummary,
  UserAddress,
  UserProfile,
}

/**
 * Header-facing session state. "pending" = a session cookie exists but the
 * profile is still loading, so UI must show a neutral placeholder instead of
 * the guest (Masuk/Daftar) actions.
 */
export type AuthStatus = "pending" | "authenticated" | "guest"

export interface AuthContextValue {
  user: UserProfile | null
  isAuthenticated: boolean
  isLoading: boolean
  authStatus: AuthStatus
  addresses: UserAddress[]
  orders: CustomerOrderSummary[]
  returnClaims: ReturnClaimRecord[]
  eligibleReturnOrders: CustomerEligibleReturnOrder[]
  login: (identity: string, pass: string) => Promise<{ success: boolean; error?: string }>
  register: (data: {
    name: string
    email: string
    phone: string
    password: string
    /** Explicit privacy / terms consent from the sign-up form (UU PDP); recorded server-side. */
    acceptedTerms: boolean
  }) => Promise<{ success: boolean; claimedOrdersCount?: number; error?: string }>
  logout: () => Promise<void>
  updateProfile: (data: Partial<UserProfile>) => Promise<{ success: boolean; error?: string }>
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ success: boolean; error?: string }>
  addAddress: (address: Omit<UserAddress, "id">) => Promise<{ success: boolean; error?: string }>
  updateAddress: (id: string, address: Partial<UserAddress>) => Promise<{ success: boolean; error?: string }>
  deleteAddress: (id: string) => Promise<{ success: boolean; error?: string }>
  setDefaultAddress: (id: string) => Promise<{ success: boolean; error?: string }>
  refreshAccountData: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({
  children,
  initialHasSession = false,
}: {
  children: React.ReactNode
  /** Server-derived: true when the httpOnly customer session cookie is present on this request. */
  initialHasSession?: boolean
}) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [addresses, setAddresses] = useState<UserAddress[]>([])
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([])
  const [returnClaims, setReturnClaims] = useState<ReturnClaimRecord[]>([])
  const [eligibleReturnOrders, setEligibleReturnOrders] = useState<CustomerEligibleReturnOrder[]>([])

  const loadAddressesAndOrders = useCallback(
    async (profile: CustomerProfilePayload) => {
      const [addrRes, ordRes, returnsRes] = await Promise.all([
        fetch("/api/store/interdispo/account/addresses", { cache: "no-store" }).catch(() => null),
        fetch("/api/store/interdispo/account/orders", { cache: "no-store" }).catch(() => null),
        fetch("/api/store/interdispo/account/returns", { cache: "no-store" }).catch(() => null),
      ])

      let nextAddresses: UserAddress[] = Array.isArray(profile.addresses)
        ? profile.addresses.map(mapAddressRecord)
        : []
      if (addrRes && addrRes.ok) {
        const addrData = (await addrRes.json().catch(() => ({}))) as {
          addresses?: CustomerAddressRecord[]
        }
        if (Array.isArray(addrData.addresses)) {
          nextAddresses = addrData.addresses.map(mapAddressRecord)
        }
      }

      let nextOrders: CustomerOrderSummary[] = []
      if (ordRes && ordRes.ok) {
        const ordData = (await ordRes.json().catch(() => ({}))) as {
          orders?: Record<string, unknown>[]
        }
        if (Array.isArray(ordData.orders)) {
          nextOrders = ordData.orders.map(mapAccountOrder)
        }
      }

      let nextClaims: ReturnClaimRecord[] = []
      let nextEligibleOrders: CustomerEligibleReturnOrder[] = []
      if (returnsRes && returnsRes.ok) {
        const retData = (await returnsRes.json().catch(() => ({}))) as Partial<CustomerAccountReturnsResponse>
        if (Array.isArray(retData.claims)) {
          nextClaims = retData.claims
        }
        if (Array.isArray(retData.eligible_orders)) {
          nextEligibleOrders = retData.eligible_orders
        }
      }

      setAddresses(nextAddresses)
      setOrders(nextOrders)
      setReturnClaims(nextClaims)
      setEligibleReturnOrders(nextEligibleOrders)
      setUser(mapProfilePayload(profile, nextOrders))
    },
    []
  )

  const refreshAccountData = useCallback(async () => {
    try {
      const res = await fetch("/api/store/interdispo/auth/me", { cache: "no-store" })
      if (!res.ok) {
        setUser(null)
        setAddresses([])
        setOrders([])
        setReturnClaims([])
        setEligibleReturnOrders([])
        return
      }
      const data = (await res.json().catch(() => ({}))) as {
        customer?: CustomerProfilePayload | null
      }
      if (!data.customer) {
        setUser(null)
        setAddresses([])
        setOrders([])
        setReturnClaims([])
        setEligibleReturnOrders([])
        return
      }
      await loadAddressesAndOrders(data.customer)
    } catch {
      setUser(null)
    }
  }, [loadAddressesAndOrders])

  useEffect(() => {
    let active = true
    refreshAccountData().finally(() => {
      if (active) setIsLoading(false)
    })
    return () => {
      active = false
    }
  }, [refreshAccountData])

  const login = useCallback(
    async (identity: string, pass: string): Promise<{ success: boolean; error?: string }> => {
      const trimmedIdentity = identity.trim()
      if (!trimmedIdentity) {
        return { success: false, error: "Mohon isi alamat email atau nomor WhatsApp Anda." }
      }
      if (!pass) return { success: false, error: "Kata sandi wajib diisi." }

      try {
        const res = await fetch("/api/store/interdispo/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identity: trimmedIdentity, password: pass }),
        })
        const data = (await res.json().catch(() => ({}))) as {
          customer?: CustomerProfilePayload
          error?: string
        }
        if (!res.ok || !data.customer) {
          return {
            success: false,
            error: data.error || "Email, nomor WhatsApp, atau kata sandi tidak sesuai.",
          }
        }
        await loadAddressesAndOrders(data.customer)
        return { success: true }
      } catch {
        return { success: false, error: "Gagal terhubung ke server autentikasi." }
      }
    },
    [loadAddressesAndOrders]
  )

  const register = useCallback(
    async (data: {
      name: string
      email: string
      phone: string
      password: string
      acceptedTerms: boolean
    }): Promise<{ success: boolean; claimedOrdersCount?: number; error?: string }> => {
      if (!data.acceptedTerms) return { success: false, error: "Setujui syarat dan ketentuan untuk melanjutkan." }
      if (!data.name.trim()) return { success: false, error: "Nama lengkap wajib diisi." }
      if (!data.email.includes("@")) return { success: false, error: "Format email tidak valid." }
      if (!data.phone.trim()) return { success: false, error: "Nomor WhatsApp wajib diisi." }
      if (!data.password || data.password.length < 6) {
        return { success: false, error: "Kata sandi minimal 6 karakter." }
      }

      try {
        const res = await fetch("/api/store/interdispo/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: data.name.trim(),
            email: data.email.trim(),
            phone: data.phone.trim(),
            password: data.password,
            acceptedTerms: true,
          }),
        })
        const body = (await res.json().catch(() => ({}))) as {
          customer?: CustomerProfilePayload
          claimedOrdersCount?: number
          error?: string
        }
        if (!res.ok || !body.customer) {
          return {
            success: false,
            error: body.error || "Pendaftaran gagal. Periksa data Anda.",
          }
        }
        await loadAddressesAndOrders(body.customer)
        return {
          success: true,
          claimedOrdersCount:
            typeof body.claimedOrdersCount === "number" ? body.claimedOrdersCount : 0,
        }
      } catch {
        return { success: false, error: "Gagal terhubung ke server pendaftaran." }
      }
    },
    [loadAddressesAndOrders]
  )

  const logout = useCallback(async () => {
    await flushCartBeforeLogout()
    await fetch("/api/store/interdispo/auth/logout", { method: "POST" }).catch(() => {})
    requestCartReset()
    setUser(null)
    setAddresses([])
    setOrders([])
    setReturnClaims([])
    setEligibleReturnOrders([])
  }, [])

  const updateProfile = useCallback(
    async (data: Partial<UserProfile>): Promise<{ success: boolean; error?: string }> => {
      const payload: Record<string, string> = {}
      if (data.name !== undefined) {
        const { first_name, last_name } = splitName(data.name)
        payload.first_name = first_name
        payload.last_name = last_name
      }
      if (data.email !== undefined) payload.email = data.email.trim()
      if (data.phone !== undefined) payload.phone = data.phone.trim()

      try {
        const res = await fetch("/api/store/interdispo/account/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const body = (await res.json().catch(() => ({}))) as {
          profile?: CustomerProfilePayload
          error?: string
        }
        if (!res.ok || !body.profile) {
          return { success: false, error: body.error || "Gagal memperbarui profil." }
        }
        setUser(mapProfilePayload(body.profile, orders))
        return { success: true }
      } catch {
        return { success: false, error: "Gagal terhubung ke server." }
      }
    },
    [orders]
  )

  const addAddress = useCallback(
    async (newAddr: Omit<UserAddress, "id">): Promise<{ success: boolean; error?: string }> => {
      try {
        const res = await fetch("/api/store/interdispo/account/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: newAddr.label,
            recipient_name: newAddr.recipientName,
            phone: newAddr.phone,
            street_address: newAddr.addressLine,
            area_id: newAddr.areaId ?? null,
            district: newAddr.district,
            city: newAddr.city,
            province: newAddr.province,
            postal_code: newAddr.postalCode,
            pinpoint_note: newAddr.pinpointNote ?? null,
            latitude: newAddr.latitude ?? null,
            longitude: newAddr.longitude ?? null,
            is_default: newAddr.isDefault,
          }),
        })
        const body = (await res.json().catch(() => ({}))) as {
          addresses?: CustomerAddressRecord[]
          error?: string
        }
        if (!res.ok) return { success: false, error: body.error || "Gagal menambah alamat." }
        if (Array.isArray(body.addresses)) {
          setAddresses(body.addresses.map(mapAddressRecord))
        }
        return { success: true }
      } catch {
        return { success: false, error: "Gagal terhubung ke server." }
      }
    },
    []
  )

  const updateAddress = useCallback(
    async (
      id: string,
      updates: Partial<UserAddress>
    ): Promise<{ success: boolean; error?: string }> => {
      try {
        const res = await fetch(
          `/api/store/interdispo/account/addresses/${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...(updates.label !== undefined ? { label: updates.label } : {}),
              ...(updates.recipientName !== undefined ? { recipient_name: updates.recipientName } : {}),
              ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
              ...(updates.addressLine !== undefined ? { street_address: updates.addressLine } : {}),
              ...(updates.areaId !== undefined ? { area_id: updates.areaId } : {}),
              ...(updates.district !== undefined ? { district: updates.district } : {}),
              ...(updates.city !== undefined ? { city: updates.city } : {}),
              ...(updates.province !== undefined ? { province: updates.province } : {}),
              ...(updates.postalCode !== undefined ? { postal_code: updates.postalCode } : {}),
              ...(updates.pinpointNote !== undefined ? { pinpoint_note: updates.pinpointNote } : {}),
              ...(updates.latitude !== undefined ? { latitude: updates.latitude } : {}),
              ...(updates.longitude !== undefined ? { longitude: updates.longitude } : {}),
              ...(updates.isDefault !== undefined ? { is_default: updates.isDefault } : {}),
            }),
          }
        )
        const body = (await res.json().catch(() => ({}))) as {
          addresses?: CustomerAddressRecord[]
          error?: string
        }
        if (!res.ok) return { success: false, error: body.error || "Gagal memperbarui alamat." }
        if (Array.isArray(body.addresses)) {
          setAddresses(body.addresses.map(mapAddressRecord))
        }
        return { success: true }
      } catch {
        return { success: false, error: "Gagal terhubung ke server." }
      }
    },
    []
  )

  const deleteAddress = useCallback(
    async (id: string): Promise<{ success: boolean; error?: string }> => {
      try {
        const res = await fetch(
          `/api/store/interdispo/account/addresses/${encodeURIComponent(id)}`,
          { method: "DELETE" }
        )
        const body = (await res.json().catch(() => ({}))) as {
          addresses?: CustomerAddressRecord[]
          error?: string
        }
        if (!res.ok) return { success: false, error: body.error || "Gagal menghapus alamat." }
        if (Array.isArray(body.addresses)) {
          setAddresses(body.addresses.map(mapAddressRecord))
        } else {
          setAddresses((prev) => prev.filter((a) => a.id !== id))
        }
        return { success: true }
      } catch {
        return { success: false, error: "Gagal terhubung ke server." }
      }
    },
    []
  )

  const setDefaultAddress = useCallback(
    async (id: string): Promise<{ success: boolean; error?: string }> => {
      return updateAddress(id, { isDefault: true })
    },
    [updateAddress]
  )

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ success: boolean; error?: string }> => {
      if (!currentPassword) {
        return { success: false, error: "Kata sandi saat ini wajib diisi." }
      }
      if (!newPassword || newPassword.length < 6) {
        return { success: false, error: "Kata sandi baru minimal 6 karakter." }
      }
      try {
        const res = await fetch("/api/store/interdispo/account/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword, newPassword }),
        })
        const body = (await res.json().catch(() => ({}))) as {
          ok?: boolean
          error?: string
        }
        if (!res.ok) {
          return {
            success: false,
            error: body.error || "Gagal memperbarui kata sandi.",
          }
        }
        return { success: true }
      } catch {
        return { success: false, error: "Gagal terhubung ke server." }
      }
    },
    []
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        authStatus: user ? "authenticated" : isLoading && initialHasSession ? "pending" : "guest",
        addresses,
        orders,
        returnClaims,
        eligibleReturnOrders,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        refreshAccountData,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

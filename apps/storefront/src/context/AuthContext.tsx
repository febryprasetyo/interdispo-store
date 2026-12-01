"use client"

import React, { createContext, useContext, useEffect, useState, useCallback } from "react"

export interface UserAddress {
  id: string
  label: string
  recipientName: string
  phone: string
  addressLine: string
  district: string
  city: string
  province: string
  postalCode: string
  isDefault: boolean
}

export interface UserProfile {
  id: string
  name: string
  email: string
  phone: string
  points: number
  totalSpend: number
  totalOrders: number
  avatarUrl?: string
}

export interface CustomerOrderSummary {
  displayId: string
  createdAt: string
  statusLabel: string
  paymentStatus: "unpaid" | "paid" | "processing" | "cancelled"
  grossAmount: number
  itemCount: number
  items: {
    title: string
    sku: string
    quantity: number
    price: number
    variant?: string
  }[]
  courierName: string
  serviceName: string
  waybillId?: string | null
  shippingAddress: string
}

interface AuthContextValue {
  user: UserProfile | null
  isAuthenticated: boolean
  isLoading: boolean
  addresses: UserAddress[]
  orders: CustomerOrderSummary[]
  login: (identity: string, pass: string) => Promise<{ success: boolean; error?: string }>
  register: (data: {
    name: string
    email: string
    phone: string
    password: string
  }) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  updateProfile: (data: Partial<UserProfile>) => void
  addAddress: (address: Omit<UserAddress, "id">) => void
  updateAddress: (id: string, address: Partial<UserAddress>) => void
  deleteAddress: (id: string) => void
  setDefaultAddress: (id: string) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const STORAGE_KEY_USER = "interdispo_auth_user"
const STORAGE_KEY_ADDRESSES = "interdispo_user_addresses"

const DEFAULT_DEMO_USER: UserProfile = {
  id: "cust_demo_01",
  name: "Onlimo CMC",
  email: "onlimo.cmc@gmail.com",
  phone: "0812-8166-2045",
  points: 1250,
  totalSpend: 1850000,
  totalOrders: 4,
}

const DEFAULT_DEMO_ADDRESSES: UserAddress[] = [
  {
    id: "addr_01",
    label: "Rumah Utama (Default)",
    recipientName: "Onlimo CMC",
    phone: "0812-8166-2045",
    addressLine: "Jl. Rw. Terate II No.6, Kawasan Industri Pulogadung",
    district: "Cakung",
    city: "Jakarta Timur",
    province: "DKI Jakarta",
    postalCode: "13920",
    isDefault: true,
  },
  {
    id: "addr_02",
    label: "Rumah Orang Tua",
    recipientName: "Onlimo Pratama",
    phone: "0812-9988-7766",
    addressLine: "Jl. Kemang Raya No. 48, RT.02/RW.05",
    district: "Mampang Prapatan",
    city: "Jakarta Selatan",
    province: "DKI Jakarta",
    postalCode: "12730",
    isDefault: false,
  },
]

const DEMO_CUSTOMER_ORDERS: CustomerOrderSummary[] = [
  {
    displayId: "INV-20261127-MLKS-572531",
    createdAt: "27 Nov 2026, 16:10 WIB",
    statusLabel: "Menunggu Pembayaran",
    paymentStatus: "unpaid",
    grossAmount: 160000,
    itemCount: 1,
    items: [
      {
        title: "Stocking Airprene Slimming Tourser - Dr. Ortho OH-507",
        sku: "OH-507-S",
        quantity: 1,
        price: 150000,
        variant: "S",
      },
    ],
    courierName: "JNE",
    serviceName: "CTC (Reguler)",
    waybillId: null,
    shippingAddress: "Jl. Rw. Terate II No.6 Kw. Industri Pulogadung, Cakung, Jakarta Timur, 13920",
  },
  {
    displayId: "IDP-20261126-8842",
    createdAt: "26 Nov 2026, 09:14 WIB",
    statusLabel: "Sedang Dikirim Kurir",
    paymentStatus: "paid",
    grossAmount: 149500,
    itemCount: 3,
    items: [
      {
        title: "Disposable Syringe 3-Part Luer Lock 3 ml (Box 100 pcs)",
        sku: "IDP-SYR-003",
        quantity: 2,
        price: 42000,
      },
      {
        title: "PU Transparent Wound Dressing 10×12 cm Steril",
        sku: "IDP-WND-001",
        quantity: 1,
        price: 50000,
      },
    ],
    courierName: "JNE Express",
    serviceName: "Reguler",
    waybillId: "JNE-IDP-9928471022",
    shippingAddress: "Jl. Kemang Raya No. 48, Mampang Prapatan, Jakarta Selatan 12730",
  },
  {
    displayId: "IDP-20261120-1092",
    createdAt: "20 Nov 2026, 14:30 WIB",
    statusLabel: "Selesai",
    paymentStatus: "paid",
    grossAmount: 435000,
    itemCount: 4,
    items: [
      {
        title: "Nitrile Examination Gloves Non-Powder Blue (Box 100 pcs) M",
        sku: "IDP-GLV-002",
        quantity: 3,
        price: 95000,
      },
      {
        title: "Alcohol Swabs 70% Isopropyl Antiseptik (Box 100 pcs)",
        sku: "IDP-SWB-001",
        quantity: 1,
        price: 25000,
      },
    ],
    courierName: "SiCepat",
    serviceName: "BEST (Next Day)",
    waybillId: "003928173491",
    shippingAddress: "Jl. Rw. Terate II No.6, Cakung, Jakarta Timur 13920",
  },
]

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [addresses, setAddresses] = useState<UserAddress[]>(DEFAULT_DEMO_ADDRESSES)
  const [orders] = useState<CustomerOrderSummary[]>(DEMO_CUSTOMER_ORDERS)

  useEffect(() => {
    try {
      const storedUser = window.localStorage.getItem(STORAGE_KEY_USER)
      const legacyDemo = window.localStorage.getItem("interdispo_demo_user")
      const storedAddresses = window.localStorage.getItem(STORAGE_KEY_ADDRESSES)

      if (storedUser) {
        setUser(JSON.parse(storedUser))
      } else if (legacyDemo) {
        // Migrate legacy simple string user
        const initialUser: UserProfile = {
          ...DEFAULT_DEMO_USER,
          name: legacyDemo,
        }
        setUser(initialUser)
        window.localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(initialUser))
      }

      if (storedAddresses) {
        setAddresses(JSON.parse(storedAddresses))
      }
    } catch {
      // Fallback in case of storage parsing error
    } finally {
      setIsLoading(false)
    }
  }, [])

  const login = useCallback(async (identity: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    if (!identity.trim()) {
      return { success: false, error: "Mohon isi email atau nomor WhatsApp." }
    }
    if (!pass || pass.length < 4) {
      return { success: false, error: "Kata sandi minimal 4 karakter." }
    }

    const trimmed = identity.trim()
    const isEmail = trimmed.includes("@")
    const loggedUser: UserProfile = {
      ...DEFAULT_DEMO_USER,
      name: isEmail ? trimmed.split("@")[0] : `User ${trimmed.slice(-4)}`,
      email: isEmail ? trimmed : `${trimmed}@customer.interdispo.id`,
      phone: isEmail ? "0812-8166-2045" : trimmed,
    }

    setUser(loggedUser)
    window.localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(loggedUser))
    window.localStorage.setItem("interdispo_demo_user", loggedUser.name)
    return { success: true }
  }, [])

  const register = useCallback(
    async (data: {
      name: string
      email: string
      phone: string
      password: string
    }): Promise<{ success: boolean; error?: string }> => {
      if (!data.name.trim()) {
        return { success: false, error: "Nama lengkap wajib diisi." }
      }
      if (!data.email.includes("@")) {
        return { success: false, error: "Format email tidak valid." }
      }
      if (!data.phone.trim()) {
        return { success: false, error: "Nomor WhatsApp wajib diisi." }
      }
      if (!data.password || data.password.length < 6) {
        return { success: false, error: "Kata sandi minimal 6 karakter." }
      }

      const newUser: UserProfile = {
        id: `cust_${Date.now()}`,
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        points: 100, // Bonus sambutan selamat datang
        totalSpend: 0,
        totalOrders: 0,
      }

      setUser(newUser)
      window.localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser))
      window.localStorage.setItem("interdispo_demo_user", newUser.name)
      return { success: true }
    },
    []
  )

  const logout = useCallback(() => {
    setUser(null)
    window.localStorage.removeItem(STORAGE_KEY_USER)
    window.localStorage.removeItem("interdispo_demo_user")
  }, [])

  const updateProfile = useCallback((data: Partial<UserProfile>) => {
    setUser((prev) => {
      if (!prev) return null
      const updated = { ...prev, ...data }
      window.localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updated))
      if (data.name) {
        window.localStorage.setItem("interdispo_demo_user", data.name)
      }
      return updated
    })
  }, [])

  const addAddress = useCallback((newAddr: Omit<UserAddress, "id">) => {
    setAddresses((prev) => {
      const id = `addr_${Date.now()}`
      let list = [...prev]
      if (newAddr.isDefault) {
        list = list.map((a) => ({ ...a, isDefault: false }))
      }
      const updated = [...list, { ...newAddr, id }]
      window.localStorage.setItem(STORAGE_KEY_ADDRESSES, JSON.stringify(updated))
      return updated
    })
  }, [])

  const updateAddress = useCallback((id: string, updates: Partial<UserAddress>) => {
    setAddresses((prev) => {
      let list = [...prev]
      if (updates.isDefault) {
        list = list.map((a) => ({ ...a, isDefault: false }))
      }
      const updated = list.map((a) => (a.id === id ? { ...a, ...updates } : a))
      window.localStorage.setItem(STORAGE_KEY_ADDRESSES, JSON.stringify(updated))
      return updated
    })
  }, [])

  const deleteAddress = useCallback((id: string) => {
    setAddresses((prev) => {
      const updated = prev.filter((a) => a.id !== id)
      window.localStorage.setItem(STORAGE_KEY_ADDRESSES, JSON.stringify(updated))
      return updated
    })
  }, [])

  const setDefaultAddress = useCallback((id: string) => {
    setAddresses((prev) => {
      const updated = prev.map((a) => ({
        ...a,
        isDefault: a.id === id,
      }))
      window.localStorage.setItem(STORAGE_KEY_ADDRESSES, JSON.stringify(updated))
      return updated
    })
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        addresses,
        orders,
        login,
        register,
        logout,
        updateProfile,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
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

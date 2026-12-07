"use client"

import { createContext, useContext, type ReactNode } from "react"
import type {
  EdukasiSettingsConfig,
  StoreBrandingConfig,
  StoreBusinessRulesConfig,
  StoreNavLinkItem,
  StorePoliciesConfig,
  TrustPillarData,
} from "@/lib/api/types"

export interface StoreSettingsContextValue {
  branding: StoreBrandingConfig
  headerNavLinks: StoreNavLinkItem[]
  footerServiceLinks: StoreNavLinkItem[]
  footerInfoLinks: StoreNavLinkItem[]
  businessRules: StoreBusinessRulesConfig
  policies: StorePoliciesConfig
  edukasiSettings: EdukasiSettingsConfig
  /** Pilar Kepercayaan aktif dari CMS (urut sesuai sortOrder). */
  trustPillars: TrustPillarData[]
  /** Lingkungan backend: sandbox menampilkan simulator & banner uji coba. */
  environment: "production" | "sandbox"
}

const StoreSettingsContext = createContext<StoreSettingsContextValue | null>(null)

export function StoreSettingsProvider({
  value,
  children,
}: {
  value: StoreSettingsContextValue
  children: ReactNode
}) {
  return (
    <StoreSettingsContext.Provider value={value}>
      {children}
    </StoreSettingsContext.Provider>
  )
}

/** Pengaturan toko dari CMS; wajib dipakai di dalam `StoreSettingsProvider` (StorefrontShell). */
export function useStoreSettings(): StoreSettingsContextValue {
  const value = useContext(StoreSettingsContext)
  if (!value) throw new Error("useStoreSettings harus dipakai di dalam StoreSettingsProvider")
  return value
}

/** Nama toko dari CMS Brand (pengganti teks nama toko yang ditulis langsung). */
export function useStoreName(): string {
  return useStoreSettings().branding.storeName
}

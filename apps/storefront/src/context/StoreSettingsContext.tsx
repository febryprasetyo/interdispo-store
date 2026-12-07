"use client"

import { createContext, useContext, type ReactNode } from "react"
import {
  MOCK_EDUKASI_SETTINGS,
  MOCK_STORE_BRANDING_POLICIES,
} from "@/lib/api/mocks/unification-mock"
import type {
  EdukasiSettingsConfig,
  StoreBrandingConfig,
  StoreBusinessRulesConfig,
  StoreNavLinkItem,
  StorePoliciesConfig,
} from "@/lib/api/types"

export interface StoreSettingsContextValue {
  branding: StoreBrandingConfig
  headerNavLinks: StoreNavLinkItem[]
  footerServiceLinks: StoreNavLinkItem[]
  footerInfoLinks: StoreNavLinkItem[]
  businessRules: StoreBusinessRulesConfig
  policies: StorePoliciesConfig
  edukasiSettings: EdukasiSettingsConfig
}

const DEFAULT_STORE_SETTINGS_CONTEXT: StoreSettingsContextValue = {
  branding: MOCK_STORE_BRANDING_POLICIES.branding,
  headerNavLinks: MOCK_STORE_BRANDING_POLICIES.headerNavLinks,
  footerServiceLinks: MOCK_STORE_BRANDING_POLICIES.footerServiceLinks,
  footerInfoLinks: MOCK_STORE_BRANDING_POLICIES.footerInfoLinks,
  businessRules: MOCK_STORE_BRANDING_POLICIES.businessRules,
  policies: MOCK_STORE_BRANDING_POLICIES.policies,
  edukasiSettings: MOCK_EDUKASI_SETTINGS,
}

const StoreSettingsContext = createContext<StoreSettingsContextValue>(
  DEFAULT_STORE_SETTINGS_CONTEXT
)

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

export function useStoreSettings(): StoreSettingsContextValue {
  return useContext(StoreSettingsContext)
}

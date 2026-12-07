"use client"

import { useMemo } from "react"
import { TopUtilityBar } from "./TopUtilityBar"
import { GuestRecoveryBanner } from "./GuestRecoveryBanner"
import { Header } from "./Header"
import { Footer } from "./Footer"
import { MobileNav } from "./MobileNav"
import { FloatingWhatsApp } from "./FloatingWhatsApp"
import { CartDrawer } from "@/components/cart/CartDrawer"
import { CmsContactProvider } from "@/context/CmsContactContext"
import {
  StoreSettingsProvider,
  type StoreSettingsContextValue,
} from "@/context/StoreSettingsContext"
import {
  MOCK_EDUKASI_SETTINGS,
  MOCK_STORE_BRANDING_POLICIES,
} from "@/lib/api/mocks/unification-mock"
import type {
  Category,
  CmsShellPayload,
  StoreConfigResponse,
  StoreSettingsPublicPayload,
} from "@/lib/api/types"

export interface StorefrontShellProps {
  children: React.ReactNode
  shellCms: CmsShellPayload
  /** Live categories fetched once on the server (header menus & footer). */
  categories: Category[]
  /** Live payment, courier, and marketplace config fetched once on the server. */
  storeConfig: StoreConfigResponse
  /** Live business rules, policies, and edukasi settings fetched once on the server. */
  storeSettings?: StoreSettingsPublicPayload
}

export function StorefrontShell({
  children,
  shellCms,
  categories,
  storeConfig,
  storeSettings,
}: StorefrontShellProps) {
  const settingsValue = useMemo<StoreSettingsContextValue>(() => {
    const fallback = MOCK_STORE_BRANDING_POLICIES
    return {
      branding: {
        ...fallback.branding,
        ...(storeSettings?.branding ?? {}),
        ...(shellCms.branding ?? {}),
      },
      headerNavLinks: Array.isArray(shellCms.headerNavLinks)
        ? shellCms.headerNavLinks
        : fallback.headerNavLinks,
      footerServiceLinks: Array.isArray(shellCms.footerServiceLinks)
        ? shellCms.footerServiceLinks
        : fallback.footerServiceLinks,
      footerInfoLinks: Array.isArray(shellCms.footerInfoLinks)
        ? shellCms.footerInfoLinks
        : fallback.footerInfoLinks,
      businessRules: {
        ...fallback.businessRules,
        ...(shellCms.businessRules ?? {}),
        ...(storeSettings?.businessRules ?? {}),
      },
      policies: {
        ...fallback.policies,
        ...(storeSettings?.policies ?? {}),
        unboxingPolicyPoints: Array.isArray(storeSettings?.policies?.unboxingPolicyPoints)
          ? storeSettings.policies.unboxingPolicyPoints
          : fallback.policies.unboxingPolicyPoints,
      },
      edukasiSettings: {
        ...MOCK_EDUKASI_SETTINGS,
        ...(storeSettings?.edukasiSettings ?? {}),
      },
    }
  }, [shellCms, storeSettings])

  return (
    <StoreSettingsProvider value={settingsValue}>
      <CmsContactProvider contact={shellCms.contact}>
        <div className="min-h-screen flex flex-col bg-canvas text-slate-900">
          <TopUtilityBar config={shellCms.topUtilityBar} />
          <GuestRecoveryBanner />
          <Header categories={categories} />
          <main className="flex-1">{children}</main>
          <Footer categories={categories} storeConfig={storeConfig} />
          <MobileNav />
          <FloatingWhatsApp />
          <CartDrawer />
        </div>
      </CmsContactProvider>
    </StoreSettingsProvider>
  )
}

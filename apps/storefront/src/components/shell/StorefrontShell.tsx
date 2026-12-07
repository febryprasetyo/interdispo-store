"use client"

import { useMemo } from "react"
import { TopUtilityBar } from "./TopUtilityBar"
import { GuestRecoveryBanner } from "./GuestRecoveryBanner"
import { Header } from "./Header"
import { Footer } from "./Footer"
import { MobileNav } from "./MobileNav"
import { FloatingWhatsApp } from "./FloatingWhatsApp"
import { CartDrawer } from "@/components/cart/CartDrawer"
import { SandboxBanner } from "./SandboxBanner"
import { CmsContactProvider } from "@/context/CmsContactContext"
import {
  StoreSettingsProvider,
  type StoreSettingsContextValue,
} from "@/context/StoreSettingsContext"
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
  storeSettings: StoreSettingsPublicPayload
}

export function StorefrontShell({
  children,
  shellCms,
  categories,
  storeConfig,
  storeSettings,
}: StorefrontShellProps) {
  // Seluruh nilai berasal dari CMS (shell + store-settings); tidak ada data cadangan lokal.
  const settingsValue = useMemo<StoreSettingsContextValue>(
    () => ({
      branding: { ...storeSettings.branding, ...(shellCms.branding ?? {}) },
      headerNavLinks: shellCms.headerNavLinks ?? [],
      footerServiceLinks: shellCms.footerServiceLinks ?? [],
      footerInfoLinks: shellCms.footerInfoLinks ?? [],
      businessRules: { ...(shellCms.businessRules ?? {}), ...storeSettings.businessRules },
      policies: storeSettings.policies,
      edukasiSettings: storeSettings.edukasiSettings,
      trustPillars: shellCms.trustPillars ?? [],
      environment: shellCms.environment ?? "sandbox",
    }),
    [shellCms, storeSettings]
  )

  return (
    <StoreSettingsProvider value={settingsValue}>
      <CmsContactProvider contact={shellCms.contact}>
        <div className="min-h-screen flex flex-col bg-canvas text-slate-900">
          {shellCms.environment === "sandbox" && <SandboxBanner />}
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

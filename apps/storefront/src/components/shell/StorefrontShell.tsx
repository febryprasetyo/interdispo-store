"use client"

import { TopUtilityBar } from "./TopUtilityBar"
import { GuestRecoveryBanner } from "./GuestRecoveryBanner"
import { Header } from "./Header"
import { Footer } from "./Footer"
import { MobileNav } from "./MobileNav"
import { FloatingWhatsApp } from "./FloatingWhatsApp"
import { CartDrawer } from "@/components/cart/CartDrawer"

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-slate-900">
      <TopUtilityBar />
      <GuestRecoveryBanner />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <MobileNav />
      <FloatingWhatsApp />
      <CartDrawer />
    </div>
  )
}

import { cache } from "react"
import type { Metadata } from "next"
import { Plus_Jakarta_Sans, Roboto_Mono } from "next/font/google"
import { CartProvider } from "@/context/CartContext"
import { AuthProvider } from "@/context/AuthContext"
import { StorefrontShell } from "@/components/shell/StorefrontShell"
import { MOCK_STORE_BRANDING_POLICIES } from "@/lib/api/mocks/unification-mock"
import { storefrontServerApi } from "@/lib/api/server"
import "./globals.css"

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
})

const robotoMono = Roboto_Mono({
  subsets: ["latin"],
  variable: "--font-roboto-mono",
  display: "swap",
})

// CMS shell content (branding, SEO, utility bar, CS contact) must reflect admin edits on every request.
export const dynamic = "force-dynamic"

const getShellBootstrap = cache(async () =>
  Promise.all([
    storefrontServerApi.getCmsShell(),
    storefrontServerApi.getCategories(),
    storefrontServerApi.getStoreConfig(),
    storefrontServerApi.getStoreSettings(),
  ])
)

export async function generateMetadata(): Promise<Metadata> {
  const [shellCms, , , storeSettings] = await getShellBootstrap()
  const branding = shellCms.branding ?? storeSettings.branding ?? MOCK_STORE_BRANDING_POLICIES.branding
  return {
    title: branding.defaultSeoTitle || MOCK_STORE_BRANDING_POLICIES.branding.defaultSeoTitle,
    description:
      branding.defaultSeoDescription || MOCK_STORE_BRANDING_POLICIES.branding.defaultSeoDescription,
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [shellCms, categories, storeConfig, storeSettings] = await getShellBootstrap()
  return (
    <html lang="id" className={`${plusJakarta.variable} ${robotoMono.variable}`}>
      <body className="min-h-screen flex flex-col font-sans antialiased bg-canvas text-slate-900">
        <AuthProvider>
          <CartProvider>
            <StorefrontShell
              shellCms={shellCms}
              categories={categories}
              storeConfig={storeConfig}
              storeSettings={storeSettings}
            >
              {children}
            </StorefrontShell>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  )
}

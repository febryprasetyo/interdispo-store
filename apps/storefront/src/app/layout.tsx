import { cache } from "react"
import { cookies } from "next/headers"
import type { Metadata } from "next"
import { Plus_Jakarta_Sans, Roboto_Mono } from "next/font/google"
import { CartProvider } from "@/context/CartContext"
import { AuthProvider } from "@/context/AuthContext"
import { StorefrontShell } from "@/components/shell/StorefrontShell"
import { storefrontServerApi } from "@/lib/api/server"
import { getSiteUrl, isIndexable } from "@/lib/seo/site"
import { CUSTOMER_TOKEN_COOKIE } from "@/app/api/store/interdispo/auth/_session"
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
  const branding = shellCms.branding ?? storeSettings.branding
  return {
    metadataBase: new URL(getSiteUrl()),
    // Judul halaman lain otomatis berakhiran nama toko dari CMS Brand.
    title: {
      default: branding.defaultSeoTitle || branding.storeName,
      template: `%s | ${branding.storeName}`,
    },
    description: branding.defaultSeoDescription || undefined,
    openGraph: {
      siteName: branding.storeName,
      locale: "id_ID",
      type: "website",
      images: branding.logoUrl ? [branding.logoUrl] : undefined,
    },
    // Fail closed: hanya production (SITE_ENV + CMS) yang boleh diindeks mesin pencari.
    ...(!isIndexable(shellCms.environment) ? { robots: { index: false, follow: false } } : {}),
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [shellCms, categories, storeConfig, storeSettings] = await getShellBootstrap()
  // Session hint so the header never renders Masuk/Daftar for a signed-in customer while the profile loads.
  const hasSessionCookie = Boolean((await cookies()).get(CUSTOMER_TOKEN_COOKIE)?.value)
  return (
    <html lang="id" className={`${plusJakarta.variable} ${robotoMono.variable}`}>
      <body className="min-h-screen flex flex-col font-sans antialiased bg-canvas text-slate-900">
        <AuthProvider initialHasSession={hasSessionCookie}>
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

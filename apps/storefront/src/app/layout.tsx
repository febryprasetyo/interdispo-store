import type { Metadata } from "next"
import { Plus_Jakarta_Sans, Roboto_Mono } from "next/font/google"
import { CartProvider } from "@/context/CartContext"
import { AuthProvider } from "@/context/AuthContext"
import { StorefrontShell } from "@/components/shell/StorefrontShell"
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

export const metadata: Metadata = {
  title: "Interdispo Store — Toko Resmi Produk Medis & Alat Kesehatan",
  description:
    "Perlengkapan Medis dan Alat Kesehatan Resmi Kemenkes RI (AKD/AKL) langsung dari Interdispo untuk kebutuhan keluarga, P3K, dan homecare.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${robotoMono.variable}`}>
      <body className="min-h-screen flex flex-col font-sans antialiased bg-canvas text-slate-900">
        <AuthProvider>
          <CartProvider>
            <StorefrontShell>{children}</StorefrontShell>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  )
}

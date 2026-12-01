"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { mockGetHomepage, mockGetStoreConfig } from "@/lib/api/mock-service"
import { storefrontApi } from "@/lib/api/client"
import type { Category, StoreConfigResponse } from "@/lib/api/types"

export function Footer() {
  const [categories, setCategories] = useState<Category[]>(
    () => mockGetHomepage().categories
  )
  const [storeConfig, setStoreConfig] = useState<StoreConfigResponse>(() =>
    mockGetStoreConfig()
  )

  useEffect(() => {
    let ignore = false

    storefrontApi
      .getCategories()
      .then((data) => {
        if (!ignore && data.length > 0) {
          setCategories(data)
        }
      })
      .catch(() => {
        // keep initial JSON-backed fallback
      })

    storefrontApi
      .getStoreConfig()
      .then((config) => {
        if (!ignore) {
          setStoreConfig(config)
        }
      })
      .catch(() => {
        // keep initial JSON-backed fallback
      })

    return () => {
      ignore = true
    }
  }, [])

  const activePayments = storeConfig.paymentMethods.filter((m) => m.is_active)
  const activeCouriers = storeConfig.shippingPartners.filter((s) => s.is_active)
  const activeMarketplaces = storeConfig.marketplaces.filter(
    (mp) => mp.is_active && Boolean(mp.url)
  )

  return (
    <footer className="bg-[#01244D] text-white mt-12 border-t border-[#01356e]">
      {/* Top Section: 3 Balanced Columns (Brand Info + Categories + Customer Service) */}
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs">
        {/* Col 1: Brand Logo & Description (5 cols on md/lg) */}
        <div className="md:col-span-5 space-y-3">
          <div className="inline-block bg-white px-3 py-1.5 rounded-lg">
            <img
              src="/images/logo-interdispo.png"
              alt="Interdispo"
              className="h-6 w-auto object-contain"
            />
          </div>
          <p className="text-slate-300 leading-relaxed max-w-md text-[13px]">
            Toko resmi Perlengkapan &amp; Alat Kesehatan berizin edar AKD &amp; AKL Kemenkes RI dengan
            stok real-time langsung dari Gudang Pusat.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-400 text-xs pt-1">
            <span>
              CS WhatsApp:{" "}
              <a
                href="https://wa.me/6281234567890"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-white font-semibold hover:underline"
              >
                0812-3456-7890
              </a>
            </span>
            <span className="hidden sm:inline text-slate-600">•</span>
            <span>Senin – Jumat 08:00 – 17:00, Sabtu 08:00 – 14:00 WIB</span>
          </div>
        </div>

        {/* Col 2: Kategori Produk Resmi (3 cols) */}
        <div className="md:col-span-3 space-y-2 text-slate-300">
          <div className="font-bold text-white mb-2 text-sm tracking-wide">
            Kategori Produk Resmi
          </div>
          {categories.slice(0, 6).map((cat) => (
            <div key={cat.id}>
              <Link
                href={`/katalog?kategori=${cat.slug}`}
                className="hover:text-white transition-colors"
              >
                {cat.name}
              </Link>
            </div>
          ))}
        </div>

        {/* Col 3: Layanan & Bantuan Pelanggan (4 cols) */}
        <div className="md:col-span-4 space-y-2 text-slate-300">
          <div className="font-bold text-white mb-2 text-sm tracking-wide">
            Layanan &amp; Bantuan
          </div>
          <div>
            <Link href="/lacak-pesanan" className="hover:text-white transition-colors">
              Lacak Status Pesanan (Tanpa Perlu Login)
            </Link>
          </div>
          <div>
            <Link href="/katalog" className="hover:text-white transition-colors">
              Cara Pemesanan &amp; Faktur Pajak Medis
            </Link>
          </div>
          <div>
            <Link href="/checkout" className="hover:text-white transition-colors">
              Pengiriman Instan Kurir &amp; Cargo Luar Kota
            </Link>
          </div>
          <div>
            <Link href="/lokasi-toko" className="hover:text-white transition-colors">
              Kebijakan Retur Kemasan Steril &amp; Garansi
            </Link>
          </div>
          <div>
            <Link href="/lokasi-toko" className="hover:text-white transition-colors">
              Lokasi Gudang Logistik &amp; Pusat Pengambilan
            </Link>
          </div>
        </div>
      </div>

      {/* Option 1: Horizontal Strip for Payments, Shipping, and Marketplaces */}
      <div className="border-t border-[#0d3460] bg-[#011C3D]">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 text-xs">
          {/* Section: Pembayaran Resmi */}
          {activePayments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                Pembayaran:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {activePayments.map((pm) => (
                  <span
                    key={pm.id}
                    className="rounded-md bg-[#163A63] py-1 px-2 font-mono text-[10px] font-semibold text-slate-200"
                  >
                    {pm.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Section: Mitra Pengiriman */}
          {activeCouriers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                Pengiriman:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {activeCouriers.map((sp) => (
                  <span
                    key={sp.id}
                    className="rounded-md bg-[#064A62] py-1 px-2 text-[10px] font-semibold text-slate-200"
                  >
                    {sp.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Section: Marketplace Resmi */}
          {activeMarketplaces.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                Official Marketplace:
              </span>
              <div className="flex items-center gap-2">
                {activeMarketplaces.map((mp) => (
                  <a
                    key={mp.id}
                    href={mp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Buka Interdispo di ${mp.name}`}
                    aria-label={`Buka Interdispo Official Store di ${mp.name}`}
                    className="h-7 w-7 rounded-lg bg-white hover:bg-slate-100 p-1 flex items-center justify-center transition-colors shrink-0 shadow-sm"
                  >
                    <img
                      src={mp.icon_url}
                      alt={mp.name}
                      className="w-full h-full object-contain"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="bg-[#01142B] py-3 text-center text-[11px] text-slate-400 border-t border-[#092244]">
        &copy; {new Date().getFullYear()} Interdispo Store. Seluruh hak cipta dilindungi.
      </div>
    </footer>
  )
}

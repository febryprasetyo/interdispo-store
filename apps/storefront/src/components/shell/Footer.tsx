"use client"

import Image from "next/image"
import Link from "next/link"
import type { Category, StoreConfigResponse, StoreNavLinkItem } from "@/lib/api/types"
import { useCmsContact, useWhatsAppHref } from "@/context/CmsContactContext"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { isSafeHref } from "@/lib/cms/icon-map"
import { getCourierIconUrl } from "@/lib/couriers/courier-icons"
import { FooterLinkColumn } from "./FooterLinkColumn"
import { categoryHref } from "@/lib/seo/category-href"

export interface FooterProps {
  categories: Category[]
  storeConfig: StoreConfigResponse
}

export function Footer({ categories, storeConfig }: FooterProps) {
  const contact = useCmsContact()
  const waHref = useWhatsAppHref()
  const { branding, footerServiceLinks, footerInfoLinks } = useStoreSettings()

  const activePayments = storeConfig.paymentMethods.filter((m) => m.is_active)
  const activeCouriers = storeConfig.shippingPartners.filter((s) => s.is_active)
  const activeMarketplaces = storeConfig.marketplaces.filter(
    (mp) => mp.is_active && Boolean(mp.url)
  )
  const activeInfoLinks = visibleLinks(footerInfoLinks)
  const infoHrefs = new Set(activeInfoLinks.map((link) => canonicalHref(link.href)))
  // Hindari tautan ganda bila data CMS lama masih menaruh tautan kebijakan di kolom Layanan.
  const activeServiceLinks = visibleLinks(footerServiceLinks).filter(
    (link) => !infoHrefs.has(canonicalHref(link.href))
  )

  const currentYear = String(new Date().getFullYear())
  const copyrightLine = branding.copyrightText.replace(/\{\{\s*year\s*\}\}/gi, currentYear)

  return (
    <footer className="bg-[#01244D] text-white mt-12 border-t border-[#01356e]">
      {/* Top Section: Brand Info + Kategori + Layanan & Bantuan + Informasi */}
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs">
        {/* Col 1: Brand Logo & Description */}
        <div className="md:col-span-6 lg:col-span-4 space-y-3">
          <div className="inline-block bg-white px-3 py-1.5 rounded-lg">
            <Image
              src={branding.logoUrl}
              alt={branding.logoAlt || branding.storeName}
              width={0}
              height={0}
              sizes="160px"
              unoptimized
              className="h-6 w-auto object-contain"
            />
          </div>
          <p className="text-slate-300 leading-relaxed max-w-md text-[13px]">
            {branding.footerTagline}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-400 text-xs pt-1">
            <span>
              CS WhatsApp:{" "}
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-white font-semibold hover:underline"
              >
                {contact.whatsappDisplay}
              </a>
            </span>
            <span className="hidden sm:inline text-slate-600">•</span>
            <span>{contact.compactHoursSummary}</span>
          </div>
        </div>

        {/* Col 2: Kategori Produk Resmi */}
        <div className="md:col-span-6 lg:col-span-2 space-y-2 text-slate-300">
          <div className="font-bold text-white mb-2 text-sm tracking-wide">
            Kategori Produk Resmi
          </div>
          {categories.slice(0, 6).map((cat) => (
            <div key={cat.id}>
              <Link
                href={categoryHref(cat.slug)}
                className="hover:text-white transition-colors"
              >
                {cat.name}
              </Link>
            </div>
          ))}
        </div>

        {/* Col 3: Layanan & Bantuan Pelanggan */}
        <FooterLinkColumn
          title="Layanan & Bantuan"
          links={activeServiceLinks}
          className="md:col-span-6 lg:col-span-3"
        />

        {/* Col 4: Informasi (Tentang, kebijakan, lokasi, kontak) */}
        <FooterLinkColumn
          title="Informasi"
          links={activeInfoLinks}
          className="md:col-span-6 lg:col-span-3"
        />
      </div>

      {/* Horizontal Strip for Payments, Shipping, and Marketplaces */}
      <div className="border-t border-[#0d3460] bg-[#011C3D]">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 text-xs">
          {/* Section: Pembayaran Resmi */}
          {activePayments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                Pembayaran:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {activePayments.map((pm) => {
                  const iconUrl = pm.icon_url?.trim()
                  if (iconUrl) {
                    return (
                      <span
                        key={pm.id}
                        title={pm.label}
                        className="h-7 w-12 rounded-lg bg-white px-1.5 py-1 flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <span className="relative block w-full h-full">
                          <Image
                            src={iconUrl}
                            alt={pm.label}
                            fill
                            unoptimized
                            sizes="48px"
                            className="object-contain"
                          />
                        </span>
                      </span>
                    )
                  }
                  return (
                    <span
                      key={pm.id}
                      className="rounded-md bg-[#163A63] py-1 px-2 font-mono text-[10px] font-semibold text-slate-200"
                    >
                      {pm.label}
                    </span>
                  )
                })}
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
                {activeCouriers.map((sp) => {
                  const iconUrl = sp.icon_url || getCourierIconUrl(sp.code)
                  if (iconUrl) {
                    return (
                      <span
                        key={sp.id}
                        title={sp.label}
                        className="h-7 w-11 rounded-lg bg-white px-1.5 py-1 flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <span className="relative block w-full h-full">
                          <Image
                            src={iconUrl}
                            alt={sp.label}
                            fill
                            unoptimized
                            sizes="44px"
                            className="object-contain"
                          />
                        </span>
                      </span>
                    )
                  }
                  return (
                    <span
                      key={sp.id}
                      className="rounded-md bg-[#064A62] py-1 px-2 text-[10px] font-semibold text-slate-200"
                    >
                      {sp.label}
                    </span>
                  )
                })}
              </div>
            </div>
          )}

          {/* Section: Marketplace Resmi */}
          {activeMarketplaces.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                Toko Resmi di Marketplace:
              </span>
              <div className="flex items-center gap-2">
                {activeMarketplaces.map((mp) => (
                  <a
                    key={mp.id}
                    href={mp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Buka ${branding.storeName} di ${mp.name}`}
                    aria-label={`Buka ${branding.storeName} Official Store di ${mp.name}`}
                    className="h-7 w-7 rounded-lg bg-white hover:bg-slate-100 p-1 flex items-center justify-center transition-colors shrink-0 shadow-sm"
                  >
                    <span className="relative block w-full h-full">
                      <Image
                        src={mp.icon_url}
                        alt={mp.name}
                        fill
                        unoptimized
                        sizes="28px"
                        className="object-contain"
                      />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="bg-[#01142B] py-3 text-center text-[11px] text-slate-400 border-t border-[#092244]">
        {copyrightLine}
      </div>
    </footer>
  )
}

function visibleLinks(links: StoreNavLinkItem[]): StoreNavLinkItem[] {
  return links
    .filter((item) => item.isActive !== false && isSafeHref(item.href))
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

/** Rute kebijakan lama yang sudah di-redirect 301 ke `/info/kebijakan-pengiriman`. */
const LEGACY_HREF_ALIASES: Record<string, string> = {
  "/info/pengiriman-instan-cargo": "/info/kebijakan-pengiriman",
  "/info/kebijakan-retur-garansi": "/info/kebijakan-pengiriman",
}

function canonicalHref(href: string): string {
  return LEGACY_HREF_ALIASES[href] ?? href
}

import type { Metadata } from "next"
import { storefrontServerApi } from "@/lib/api/server"
import { JsonLd } from "@/components/seo/JsonLd"
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonld/organization"
import { buildPageMetadata } from "@/lib/seo/metadata"
import { getSeoShell, getSeoStoreLocation, SERVED_AREAS } from "@/lib/seo/page-data"
import { HeroSlider } from "@/components/home/HeroSlider"
import { TrustPillars } from "@/components/home/TrustPillars"
import { CategoryCircles } from "@/components/home/CategoryCircles"
import { BestDeals } from "@/components/home/BestDeals"
import { BestSellersSlider } from "@/components/home/BestSellersSlider"
import { CategoryShowcase } from "@/components/home/CategoryShowcase"
import { HealthTips } from "@/components/home/HealthTips"

// CMS content must reflect admin edits immediately (no ISR cache).
export const dynamic = "force-dynamic"

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSeoShell()
  return buildPageMetadata({ path: "/", siteName: branding.storeName, fallbackImage: branding.logoUrl || undefined })
}

export default async function HomePage() {
  const [data, { shellCms, branding }, location] = await Promise.all([
    storefrontServerApi.getHomepage(),
    getSeoShell(),
    getSeoStoreLocation().catch(() => null),
  ])

  return (
    <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 pt-0 pb-6 sm:py-7 space-y-6 sm:space-y-10">
      <JsonLd
        data={[
          organizationJsonLd({
            branding,
            contact: shellCms.contact,
            address: location?.warehouseCard.address,
            areaServed: SERVED_AREAS,
          }),
          websiteJsonLd(branding.storeName),
        ]}
      />
      {/* 1. Full-banner hero: 4:1 desktop, 2:1 mobile art direction (full-bleed on mobile) */}
      <HeroSlider slides={data.heroSlides} autoplayMs={data.heroAutoplayMs} />

      {/* 2. 4 Clinical Trust Pillars */}
      <TrustPillars pillars={data.trustPillars} />

      {/* 3. Kategori Produk Resmi Interdispo (tanpa counter, Produk & Varian) */}
      <CategoryCircles categories={data.categories} meta={data.featuredCategoriesMeta} />

      {/* 4. Penawaran Spesial Minggu Ini (Figma exact) */}
      <BestDeals deals={data.deals} config={data.bestDealsConfig} />

      {/* 5. Produk Terlaris Interdispo (CMS-configured slider) */}
      <BestSellersSlider products={data.bestSellers} config={data.bestSellersConfig} />

      {/* 6. 3 Main Category Showcases (Persis Figma Versi A) */}
      <div className="space-y-9">
        {data.showcases.map((showcase) => (
          <CategoryShowcase
            key={showcase.id}
            sectionTitle={showcase.sectionTitle}
            kiker={showcase.kiker}
            bannerTitle={showcase.bannerTitle}
            bannerImage={showcase.bannerImage}
            categorySlug={showcase.categorySlug}
            products={showcase.products}
            variant={showcase.variant}
            kikerColor={showcase.kikerColor}
            titleColor={showcase.titleColor}
            buttonBgColor={showcase.buttonBgColor}
            buttonTextColor={showcase.buttonTextColor}
            ctaLabel={showcase.ctaLabel}
            filterUrl={showcase.filterUrl}
          />
        ))}
      </div>

      {/* 7. Berita & Edukasi Kesehatan Interdispo */}
      <HealthTips tips={data.healthTips} settings={data.edukasiSettings} />
    </div>
  )
}

import { storefrontServerApi } from "@/lib/api/server"
import { HeroSlider } from "@/components/home/HeroSlider"
import { TrustPillars } from "@/components/home/TrustPillars"
import { CategoryCircles } from "@/components/home/CategoryCircles"
import { BestDeals } from "@/components/home/BestDeals"
import { BestSellersSlider } from "@/components/home/BestSellersSlider"
import { CategoryShowcase } from "@/components/home/CategoryShowcase"
import { HealthTips } from "@/components/home/HealthTips"

export default async function HomePage() {
  const data = await storefrontServerApi.getHomepage()

  return (
    <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7 space-y-9 sm:space-y-10">
      {/* 1. Full-Width 3-Slide Flat Solid Hero Slider */}
      <HeroSlider slides={data.heroSlides} />

      {/* 2. 4 Clinical Trust Pillars */}
      <TrustPillars pillars={data.trustPillars} />

      {/* 3. Kategori Produk Resmi Interdispo (tanpa counter, Produk & Varian) */}
      <CategoryCircles categories={data.categories} />

      {/* 4. Penawaran Spesial Minggu Ini (Figma exact) */}
      <BestDeals deals={data.deals} />

      {/* 5. Produk Terlaris Interdispo (Top 10 by soldCount, slider tanpa kategori) */}
      <BestSellersSlider products={data.bestSellers} />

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
          />
        ))}
      </div>

      {/* 7. Berita & Edukasi Kesehatan Interdispo */}
      <HealthTips tips={data.healthTips} />
    </div>
  )
}

"use client"

import { useMemo, useState } from "react"
import { Filter, MessageCircle, RotateCcw, Search, SlidersHorizontal } from "lucide-react"
import { ProductCard } from "@/components/product/ProductCard"
import { useWhatsAppHref } from "@/context/CmsContactContext"
import { useStoreSettings } from "@/context/StoreSettingsContext"
import { Breadcrumb, EmptyStateCard, SkeletonRegion, StatusBadge, type BreadcrumbItem } from "@/components/ui"
import { ProductGridSkeleton } from "@/components/product/ProductCardSkeleton"
import { ActiveFilterChips } from "./ActiveFilterChips"
import { CatalogFilterPanel } from "./CatalogFilterPanel"
import { MobileFilterDrawer } from "./MobileFilterDrawer"
import type { Category, Product } from "@/lib/api/types"
import { SORT_LABELS, useCatalogFilters, type SortOption } from "./useCatalogFilters"

export interface CatalogClientProps {
  /** Category from the `/katalog/<slug>` path; omitted on `/katalog`. */
  categorySlug?: string
  initialCategories: Category[]
  /** Server-rendered products for the current URL. */
  initialProducts: Product[]
}

export function CatalogClient({ categorySlug, initialCategories, initialProducts }: CatalogClientProps) {
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const f = useCatalogFilters({ categorySlug, initialCategories, initialProducts })
  const { branding } = useStoreSettings()
  const waCatalogHref = useWhatsAppHref(`Halo ${branding.storeName}, saya sedang mencari produk medis di katalog.`)

  const breadcrumbItems = useMemo<BreadcrumbItem[]>(() => {
    const items: BreadcrumbItem[] = [
      { label: "Beranda", href: "/" },
      { label: "Katalog", href: f.activeCategory ? "/katalog" : undefined },
    ]
    if (f.activeCategory) items.push({ label: f.activeCategory.name })
    return items
  }, [f.activeCategory])

  const pageTitle = f.activeQuery
    ? `Hasil Pencarian "${f.activeQuery}"`
    : f.activeCategory
      ? f.activeCategory.name
      : `Katalog Produk Medis ${branding.storeName}`

  const pageDescription = f.activeQuery
    ? `Menampilkan produk yang sesuai dengan kata kunci "${f.activeQuery}".`
    : f.activeCategory
      ? f.activeCategory.description
      : branding.defaultSeoDescription

  const introText = !f.activeQuery ? f.activeCategory?.introText?.trim() : undefined

  const sharedFilterPanelProps = {
    categories: f.categories,
    totalAllProducts: f.totalAllProducts,
    activeCategorySlug: f.activeCategorySlug,
    onSelectCategory: f.setCategory,
    minPriceInput: f.minPriceInput,
    maxPriceInput: f.maxPriceInput,
    onMinPriceChange: f.setMinPriceInput,
    onMaxPriceChange: f.setMaxPriceInput,
    hasAppliedPrice: f.appliedMinPrice !== null || f.appliedMaxPrice !== null,
    onApplyPrice: f.handleApplyPriceFilter,
    onResetPrice: f.handleResetPrice,
    izinEdar: f.izinEdar,
    onIzinEdarChange: f.setIzinEdar,
    inStockOnly: f.inStockOnly,
    onInStockChange: f.setInStockOnly,
  }

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      <section className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Breadcrumb items={breadcrumbItems} className="mb-3" />

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center flex-wrap gap-2.5 mb-1.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#01244D] tracking-tight">
                  {pageTitle}
                </h1>
                <StatusBadge tone="info" size="md" className="font-mono tabular-nums bg-white! border-slate-200!">
                  {f.filteredProducts.length} SKU
                </StatusBadge>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{pageDescription}</p>
              {introText ? <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">{introText}</p> : null}
            </div>

            <form onSubmit={f.handleSearchSubmit} className="w-full md:w-80 flex items-center gap-2">
              <label htmlFor="catalog-search" className="sr-only">
                Cari produk medis di katalog
              </label>
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="catalog-search"
                  type="search"
                  value={f.localSearch}
                  onChange={(e) => f.setLocalSearch(e.target.value)}
                  placeholder="Cari spuit, masker, kasa, AKD..."
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#014EA2] focus:ring-2 focus:ring-[#014EA2]/20"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-lg bg-[#014EA2] text-white text-sm font-semibold hover:bg-[#01244D] transition-colors shrink-0"
              >
                Cari
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <aside
            aria-label="Filter Katalog"
            className="hidden lg:flex flex-col w-72 shrink-0 bg-white border border-slate-200 rounded-xl sticky top-28 shadow-xs"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-white shrink-0">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#014EA2]" aria-hidden="true" />
                <span className="text-sm font-bold text-[#01244D]">Filter Produk</span>
                {f.activeFilterCount > 0 && (
                  <span className="font-mono tabular-nums text-xs px-1.5 py-0.2 rounded-full bg-[#014EA2] text-white font-bold">
                    {f.activeFilterCount}
                  </span>
                )}
              </div>
              {f.hasActiveFilters && (
                <button
                  type="button"
                  onClick={f.handleResetFilters}
                  className="text-xs font-bold text-[#014EA2] hover:text-[#01244D] hover:underline transition-colors"
                >
                  Hapus Semua Filter
                </button>
              )}
            </div>

            <div className="p-4">
              <CatalogFilterPanel {...sharedFilterPanelProps} />
            </div>
          </aside>

          <div className="flex-1 w-full min-w-0">
            <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-[#01244D] hover:bg-slate-50"
                >
                  <Filter className="w-4 h-4 text-[#014EA2]" aria-hidden="true" />
                  <span>Filter</span>
                  {f.activeFilterCount > 0 && (
                    <span className="font-mono tabular-nums text-xs px-1.5 py-0.5 rounded-full bg-[#014EA2] text-white">
                      {f.activeFilterCount}
                    </span>
                  )}
                </button>
                <p className="text-xs sm:text-sm text-slate-600" aria-live="polite">
                  Menampilkan{" "}
                  <strong className="font-mono tabular-nums text-[#01244D]">
                    {f.filteredProducts.length}
                  </strong>{" "}
                  produk medis
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="catalog-sort" className="text-xs font-semibold text-slate-600 shrink-0">
                  Urutkan:
                </label>
                <select
                  id="catalog-sort"
                  value={f.sortBy}
                  onChange={(e) => f.setSortBy(e.target.value as SortOption)}
                  className="min-h-[44px] flex-1 sm:flex-none px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#014EA2]"
                >
                  {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                    <option key={key} value={key}>
                      {SORT_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <ActiveFilterChips
              activeCategory={f.activeCategory}
              activeQuery={f.activeQuery}
              izinEdar={f.izinEdar}
              inStockOnly={f.inStockOnly}
              appliedMinPrice={f.appliedMinPrice}
              appliedMaxPrice={f.appliedMaxPrice}
              onClearCategory={() => f.setCategory("")}
              onClearQuery={f.clearSearch}
              onClearIzinEdar={() => f.setIzinEdar("all")}
              onClearInStock={() => f.setInStockOnly(false)}
              onClearPrice={f.handleResetPrice}
              onResetAll={f.handleResetFilters}
            />

            {f.isLoading && f.filteredProducts.length === 0 ? (
              <SkeletonRegion label="Memuat produk">
                <ProductGridSkeleton count={8} />
              </SkeletonRegion>
            ) : f.filteredProducts.length > 0 ? (
              <div
                aria-busy={f.isLoading}
                className={`grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 transition-opacity ${f.isLoading ? "opacity-60" : ""}`}
              >
                {f.filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <EmptyStateCard
                icon={<Search className="w-7 h-7" aria-hidden="true" />}
                title="Produk Medis Tidak Ditemukan"
                description={`Coba ubah kata kunci pencarian, hapus beberapa filter aktif, atau pilih salah satu kategori utama ${branding.storeName} di bawah ini.`}
                actions={
                  <>
                    <button
                      type="button"
                      onClick={f.handleResetFilters}
                      className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#014EA2] text-white text-sm font-semibold hover:bg-[#01244D] transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      Tampilkan Semua Produk
                    </button>
                    <a
                      href={waCatalogHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      Tanya CS via WhatsApp
                    </a>
                  </>
                }
              >
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {f.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => f.handleQuickCategorySelect(cat.slug)}
                      className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#EEF5FC] text-[#014EA2] text-xs font-semibold hover:bg-[#014EA2] hover:text-white transition-colors"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </EmptyStateCard>
            )}
          </div>
        </div>
      </div>

      <MobileFilterDrawer
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        resultCount={f.filteredProducts.length}
      >
        <CatalogFilterPanel
          {...sharedFilterPanelProps}
          onSelectClose={() => setMobileFilterOpen(false)}
        />
      </MobileFilterDrawer>
    </div>
  )
}

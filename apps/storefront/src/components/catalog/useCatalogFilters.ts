"use client"

import { useCallback, useEffect, useMemo, useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import type { Category, Product } from "@/lib/api/types"
import { categoryHref } from "@/lib/seo/category-href"
import {
  parseCatalogFilters,
  parsePriceParam,
  type IzinEdarFilter,
  type SortOption,
} from "@/lib/catalog/catalog-params"

export { SORT_LABELS, type IzinEdarFilter, type SortOption } from "@/lib/catalog/catalog-params"

interface UrlFilterUpdates {
  q?: string | null
  sort?: SortOption | null
  izin?: IzinEdarFilter | null
  inStock?: boolean | null
  minPrice?: number | null
  maxPrice?: number | null
}

const FILTER_KEYS = ["q", "izin", "inStock", "minPrice", "maxPrice"] as const

export interface UseCatalogFiltersOptions {
  /** Active category from the `/katalog/<slug>` path; empty/undefined on `/katalog`. */
  categorySlug?: string
  initialCategories: Category[]
  initialProducts: Product[]
}

function withQuery(path: string, params: URLSearchParams): string {
  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}

/**
 * Catalog filter state synchronized with the URL. The category lives in the path
 * (`/katalog/<slug>`); `q`, `sort`, `izin`, `inStock`, `minPrice`, `maxPrice` live in the query.
 * Products are server-rendered for the current URL, so every filter change is a router
 * navigation whose new `initialProducts` arrive with it (no client fetch on mount).
 */
export function useCatalogFilters({
  categorySlug,
  initialCategories,
  initialProducts,
}: UseCatalogFiltersOptions) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [isLoading, startTransition] = useTransition()

  const activeCategorySlug = categorySlug || ""
  const { activeQuery, sortBy, izinEdar, inStockOnly, appliedMinPrice, appliedMaxPrice } =
    parseCatalogFilters(new URLSearchParams(searchParams.toString()))

  const [localSearch, setLocalSearch] = useState(activeQuery)
  const [minPriceInput, setMinPriceInput] = useState(
    appliedMinPrice !== null ? String(appliedMinPrice) : ""
  )
  const [maxPriceInput, setMaxPriceInput] = useState(
    appliedMaxPrice !== null ? String(appliedMaxPrice) : ""
  )
  const categories = initialCategories
  const filteredProducts = initialProducts

  useEffect(() => setLocalSearch(activeQuery), [activeQuery])
  useEffect(
    () => setMinPriceInput(appliedMinPrice !== null ? String(appliedMinPrice) : ""),
    [appliedMinPrice]
  )
  useEffect(
    () => setMaxPriceInput(appliedMaxPrice !== null ? String(appliedMaxPrice) : ""),
    [appliedMaxPrice]
  )

  const navigate = useCallback(
    (href: string) => startTransition(() => router.push(href, { scroll: false })),
    [router]
  )

  /** Current query without the legacy `kategori` param (category is in the path). */
  const currentParams = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete("kategori")
    return params
  }, [searchParams])

  const updateUrlParams = useCallback(
    (updates: UrlFilterUpdates) => {
      const params = currentParams()
      const values: Record<keyof UrlFilterUpdates, string | null | undefined> = {
        q: updates.q === undefined ? undefined : updates.q?.trim() || null,
        sort: updates.sort === undefined ? undefined : updates.sort !== "popular" ? updates.sort : null,
        izin: updates.izin === undefined ? undefined : updates.izin !== "all" ? updates.izin : null,
        inStock: updates.inStock === undefined ? undefined : updates.inStock ? "true" : null,
        minPrice:
          updates.minPrice === undefined ? undefined : updates.minPrice ? String(updates.minPrice) : null,
        maxPrice:
          updates.maxPrice === undefined ? undefined : updates.maxPrice ? String(updates.maxPrice) : null,
      }
      for (const [key, val] of Object.entries(values)) {
        if (val === undefined) continue
        if (val) params.set(key, val)
        else params.delete(key)
      }
      navigate(withQuery(pathname, params))
    },
    [currentParams, navigate, pathname]
  )

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === activeCategorySlug),
    [categories, activeCategorySlug]
  )

  const totalAllProducts = useMemo(
    () => categories.reduce((sum, cat) => sum + cat.skuCount, 0),
    [categories]
  )

  const setCategory = useCallback(
    (slug: string) => {
      const params = currentParams()
      navigate(slug ? categoryHref(slug, params) : withQuery("/katalog", params))
    },
    [currentParams, navigate]
  )
  const setSortBy = useCallback((sort: SortOption) => updateUrlParams({ sort }), [updateUrlParams])
  const setIzinEdar = useCallback(
    (izin: IzinEdarFilter) => updateUrlParams({ izin }),
    [updateUrlParams]
  )
  const setInStockOnly = useCallback(
    (inStock: boolean) => updateUrlParams({ inStock }),
    [updateUrlParams]
  )
  const handleSearchSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      updateUrlParams({ q: localSearch })
    },
    [localSearch, updateUrlParams]
  )
  const clearSearch = useCallback(() => {
    setLocalSearch("")
    updateUrlParams({ q: "" })
  }, [updateUrlParams])

  const handleApplyPriceFilter = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault()
      updateUrlParams({
        minPrice: parsePriceParam(minPriceInput),
        maxPrice: parsePriceParam(maxPriceInput),
      })
    },
    [minPriceInput, maxPriceInput, updateUrlParams]
  )

  const handleResetPrice = useCallback(() => {
    setMinPriceInput("")
    setMaxPriceInput("")
    updateUrlParams({ minPrice: null, maxPrice: null })
  }, [updateUrlParams])

  const resetLocalInputs = useCallback(() => {
    setLocalSearch("")
    setMinPriceInput("")
    setMaxPriceInput("")
  }, [])

  const handleResetFilters = useCallback(() => {
    resetLocalInputs()
    navigate("/katalog")
  }, [navigate, resetLocalInputs])

  /** Jumps to a category, dropping search/permit/stock/price filters but keeping sort. */
  const handleQuickCategorySelect = useCallback(
    (slug: string) => {
      resetLocalInputs()
      const params = currentParams()
      FILTER_KEYS.forEach((key) => params.delete(key))
      navigate(categoryHref(slug, params))
    },
    [currentParams, navigate, resetLocalInputs]
  )

  const hasActiveFilters =
    Boolean(activeCategorySlug) ||
    Boolean(activeQuery) ||
    izinEdar !== "all" ||
    inStockOnly ||
    appliedMinPrice !== null ||
    appliedMaxPrice !== null

  const activeFilterCount =
    (activeCategorySlug ? 1 : 0) +
    (izinEdar !== "all" ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (appliedMinPrice !== null || appliedMaxPrice !== null ? 1 : 0)

  return {
    categories,
    activeCategory,
    activeCategorySlug,
    activeQuery,
    sortBy,
    izinEdar,
    inStockOnly,
    localSearch,
    setLocalSearch,
    minPriceInput,
    setMinPriceInput,
    maxPriceInput,
    setMaxPriceInput,
    appliedMinPrice,
    appliedMaxPrice,
    filteredProducts,
    isLoading,
    totalAllProducts,
    hasActiveFilters,
    activeFilterCount,
    setCategory,
    setSortBy,
    setIzinEdar,
    setInStockOnly,
    handleSearchSubmit,
    clearSearch,
    handleApplyPriceFilter,
    handleResetPrice,
    handleResetFilters,
    handleQuickCategorySelect,
  }
}

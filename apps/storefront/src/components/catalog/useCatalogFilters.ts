"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { getCategories, getProducts } from "@/lib/data/catalog"
import { storefrontApi } from "@/lib/api/client"
import type { Category, Product } from "@/lib/api/types"

export type SortOption = "popular" | "price-asc" | "price-desc" | "discount"
export type IzinEdarFilter = "all" | "akd" | "akl"

export const SORT_LABELS: Record<SortOption, string> = {
  popular: "Terpopuler",
  "price-asc": "Harga Terendah",
  "price-desc": "Harga Tertinggi",
  discount: "Diskon Terbesar",
}

function parseSortParam(value: string | null): SortOption {
  if (
    value === "popular" ||
    value === "price-asc" ||
    value === "price-desc" ||
    value === "discount"
  ) {
    return value
  }
  return "popular"
}

function parseIzinParam(value: string | null): IzinEdarFilter {
  const normalized = value?.trim().toLowerCase()
  return normalized === "akd" || normalized === "akl" ? normalized : "all"
}

function parseInStockParam(value: string | null): boolean {
  const normalized = value?.trim().toLowerCase()
  return normalized === "true" || normalized === "1"
}

function parsePriceParam(value: string | null): number | null {
  if (!value) return null
  const digits = value.replace(/\D/g, "")
  if (!digits) return null
  const parsed = Number.parseInt(digits, 10)
  return !Number.isNaN(parsed) && parsed > 0 ? parsed : null
}

interface UrlFilterUpdates {
  kategori?: string | null
  q?: string | null
  sort?: SortOption | null
  izin?: IzinEdarFilter | null
  inStock?: boolean | null
  minPrice?: number | null
  maxPrice?: number | null
}

/**
 * Manages catalog filter state synchronized with URL query parameters
 * (`kategori`, `q`, `sort`, `izin`, `inStock`, `minPrice`, `maxPrice`)
 * and loads categories/products from `storefrontApi`.
 */
export function useCatalogFilters() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const activeCategorySlug = searchParams.get("kategori") || ""
  const activeQuery = searchParams.get("q") || ""
  const sortBy = parseSortParam(searchParams.get("sort"))
  const izinEdar = parseIzinParam(searchParams.get("izin"))
  const inStockOnly = parseInStockParam(searchParams.get("inStock"))
  const appliedMinPrice = parsePriceParam(searchParams.get("minPrice"))
  const appliedMaxPrice = parsePriceParam(searchParams.get("maxPrice"))

  const [localSearch, setLocalSearch] = useState(activeQuery)
  const [minPriceInput, setMinPriceInput] = useState(
    appliedMinPrice !== null ? String(appliedMinPrice) : ""
  )
  const [maxPriceInput, setMaxPriceInput] = useState(
    appliedMaxPrice !== null ? String(appliedMaxPrice) : ""
  )
  const [categories, setCategories] = useState<Category[]>(() => getCategories())
  const [products, setProducts] = useState<Product[]>(() =>
    getProducts({
      categorySlug: activeCategorySlug || undefined,
      search: activeQuery || undefined,
      akdOnly: izinEdar === "akd" ? true : undefined,
      inStockOnly: inStockOnly || undefined,
      sort: sortBy,
    })
  )

  useEffect(() => setLocalSearch(activeQuery), [activeQuery])
  useEffect(
    () => setMinPriceInput(appliedMinPrice !== null ? String(appliedMinPrice) : ""),
    [appliedMinPrice]
  )
  useEffect(
    () => setMaxPriceInput(appliedMaxPrice !== null ? String(appliedMaxPrice) : ""),
    [appliedMaxPrice]
  )

  useEffect(() => {
    let ignore = false
    storefrontApi
      .getCategories()
      .then((data) => {
        if (!ignore && data.length > 0) setCategories(data)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    let ignore = false
    storefrontApi
      .getProducts({
        categorySlug: activeCategorySlug || undefined,
        search: activeQuery || undefined,
        akdOnly: izinEdar === "akd" ? true : undefined,
        inStockOnly: inStockOnly || undefined,
        sort: sortBy,
      })
      .then(({ products: fetched }) => {
        if (!ignore) setProducts(fetched)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [activeCategorySlug, activeQuery, izinEdar, inStockOnly, sortBy])

  const updateUrlParams = useCallback(
    (updates: UrlFilterUpdates) => {
      const params = new URLSearchParams(searchParams.toString())
      const entries: Array<[string, string | null | undefined]> = [
        ["kategori", updates.kategori],
        ["q", updates.q?.trim()],
        ["sort", updates.sort && updates.sort !== "popular" ? updates.sort : null],
        ["izin", updates.izin && updates.izin !== "all" ? updates.izin : null],
        ["inStock", updates.inStock ? "true" : null],
        ["minPrice", updates.minPrice && updates.minPrice > 0 ? String(updates.minPrice) : null],
        ["maxPrice", updates.maxPrice && updates.maxPrice > 0 ? String(updates.maxPrice) : null],
      ]
      const keys: Array<keyof UrlFilterUpdates> = [
        "kategori", "q", "sort", "izin", "inStock", "minPrice", "maxPrice",
      ]
      keys.forEach((key, idx) => {
        if (updates[key] === undefined) return
        const [paramKey, val] = entries[idx]
        if (val) params.set(paramKey, val)
        else params.delete(paramKey)
      })
      const qs = params.toString()
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [pathname, router, searchParams]
  )

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === activeCategorySlug),
    [categories, activeCategorySlug]
  )

  const filteredProducts = useMemo(() => {
    let result = products
    if (izinEdar === "akd") {
      result = result.filter((p) =>
        p.metadata.nie_akd_akl?.toUpperCase().startsWith("AKD")
      )
    } else if (izinEdar === "akl") {
      result = result.filter((p) =>
        p.metadata.nie_akd_akl?.toUpperCase().startsWith("AKL")
      )
    }
    if (inStockOnly) result = result.filter((p) => p.stock > 0)
    if (appliedMinPrice !== null) {
      result = result.filter((p) => p.price >= appliedMinPrice)
    }
    if (appliedMaxPrice !== null) {
      result = result.filter((p) => p.price <= appliedMaxPrice)
    }
    return result
  }, [products, izinEdar, inStockOnly, appliedMinPrice, appliedMaxPrice])

  const totalAllProducts = useMemo(
    () => categories.reduce((sum, cat) => sum + cat.skuCount, 0),
    [categories]
  )

  const setCategory = useCallback(
    (slug: string) => updateUrlParams({ kategori: slug }),
    [updateUrlParams]
  )
  const setSortBy = useCallback(
    (sort: SortOption) => updateUrlParams({ sort }),
    [updateUrlParams]
  )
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

  const handleResetFilters = useCallback(() => {
    setLocalSearch("")
    setMinPriceInput("")
    setMaxPriceInput("")
    router.push(pathname, { scroll: false })
  }, [pathname, router])

  const handleQuickCategorySelect = useCallback(
    (slug: string) => {
      setLocalSearch("")
      setMinPriceInput("")
      setMaxPriceInput("")
      updateUrlParams({
        kategori: slug,
        q: "",
        izin: "all",
        inStock: false,
        minPrice: null,
        maxPrice: null,
      })
    },
    [updateUrlParams]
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

import { toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import {
  createCategoryApi,
  createCollectionApi,
  deleteCategoryApi,
  deleteCollectionApi,
  getCategoryDetailApi,
  listCategoriesApi,
  listCategoryProductsApi,
  listCollectionsApi,
  updateCategoryApi,
  updateCollectionApi,
} from "./category-api"
import type {
  CategoryProductItem,
  CategoryStatusSegment,
  CreateCategoryInput,
  CreateCollectionInput,
  ProductCategoryRecord,
  ProductCollectionRecord,
  UpdateCategoryInput,
  UpdateCollectionInput,
} from "./types"

const PAGE_LIMIT = 20

export function useCategoriesAndCollections() {
  const [categories, setCategories] = useState<ProductCategoryRecord[]>([])
  const [collections, setCollections] = useState<ProductCollectionRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [categorySearch, setCategorySearch] = useState("")
  const [categorySegment, setCategorySegment] = useState<CategoryStatusSegment>("all")
  const [categoryOffset, setCategoryOffset] = useState(0)

  const [collectionSearch, setCollectionSearch] = useState("")
  const [collectionOffset, setCollectionOffset] = useState(0)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [catList, colList] = await Promise.all([
        listCategoriesApi(),
        listCollectionsApi(),
      ])
      setCategories(catList)
      setCollections(colList)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data kategori dan koleksi produk."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const runMutation = useCallback(
    async (fn: () => Promise<void>, successMsg: string, fallbackErr: string) => {
      setSubmitting(true)
      try {
        await fn()
        toast.success(successMsg)
        await reload()
        return true
      } catch (err) {
        toast.error(err instanceof Error ? err.message : fallbackErr)
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [reload]
  )

  const saveCategory = useCallback(
    (editingId: string | null, payload: CreateCategoryInput | UpdateCategoryInput) =>
      runMutation(
        async () => {
          if (editingId) {
            await updateCategoryApi(editingId, payload)
          } else {
            await createCategoryApi(payload as CreateCategoryInput)
          }
        },
        editingId
          ? "Kategori produk berhasil diperbarui."
          : "Kategori produk berhasil ditambahkan.",
        "Gagal menyimpan kategori produk."
      ),
    [runMutation]
  )

  const removeCategory = useCallback(
    (id: string) =>
      runMutation(
        () => deleteCategoryApi(id),
        "Kategori produk berhasil dihapus.",
        "Gagal menghapus kategori produk."
      ),
    [runMutation]
  )

  const saveCollection = useCallback(
    (editingId: string | null, payload: CreateCollectionInput | UpdateCollectionInput) =>
      runMutation(
        async () => {
          if (editingId) {
            await updateCollectionApi(editingId, payload)
          } else {
            await createCollectionApi(payload as CreateCollectionInput)
          }
        },
        editingId
          ? "Koleksi produk berhasil diperbarui."
          : "Koleksi produk berhasil ditambahkan.",
        "Gagal menyimpan koleksi produk."
      ),
    [runMutation]
  )

  const removeCollection = useCallback(
    (id: string) =>
      runMutation(
        () => deleteCollectionApi(id),
        "Koleksi produk berhasil dihapus.",
        "Gagal menghapus koleksi produk."
      ),
    [runMutation]
  )

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase()
    return categories.filter((cat) => {
      if (categorySegment === "active" && cat.is_active === false) return false
      if (categorySegment === "inactive" && cat.is_active !== false) return false
      if (categorySegment === "internal" && !cat.is_internal) return false
      if (!q) return true
      const name = (cat.name ?? "").toLowerCase()
      const handle = (cat.handle ?? "").toLowerCase()
      const parentName = (cat.parent_category?.name ?? "").toLowerCase()
      return name.includes(q) || handle.includes(q) || parentName.includes(q)
    })
  }, [categories, categorySearch, categorySegment])

  const paginatedCategories = useMemo(
    () => filteredCategories.slice(categoryOffset, categoryOffset + PAGE_LIMIT),
    [filteredCategories, categoryOffset]
  )

  const filteredCollections = useMemo(() => {
    const q = collectionSearch.trim().toLowerCase()
    if (!q) return collections
    return collections.filter((col) => {
      const title = (col.title ?? "").toLowerCase()
      const handle = (col.handle ?? "").toLowerCase()
      return title.includes(q) || handle.includes(q)
    })
  }, [collections, collectionSearch])

  const paginatedCollections = useMemo(
    () => filteredCollections.slice(collectionOffset, collectionOffset + PAGE_LIMIT),
    [filteredCollections, collectionOffset]
  )

  const kpis = useMemo(() => {
    const totalCategories = categories.length
    const activeCategories = categories.filter((c) => c.is_active !== false).length
    const totalCollections = collections.length
    const uniqueProductIds = new Set<string>()
    for (const cat of categories) {
      if (Array.isArray(cat.products)) {
        for (const p of cat.products) {
          if (p?.id) uniqueProductIds.add(p.id)
        }
      }
    }
    return {
      totalCategories,
      activeCategories,
      totalCollections,
      categorizedProducts: uniqueProductIds.size,
    }
  }, [categories, collections])

  return {
    categories,
    collections,
    loading,
    submitting,
    error,
    setError,
    reload,
    saveCategory,
    removeCategory,
    saveCollection,
    removeCollection,
    kpis,
    categorySearch,
    setCategorySearch: useCallback((q: string) => { setCategorySearch(q); setCategoryOffset(0) }, []),
    categorySegment,
    setCategorySegment: useCallback((seg: CategoryStatusSegment) => { setCategorySegment(seg); setCategoryOffset(0) }, []),
    categoryOffset,
    setCategoryOffset,
    categoryLimit: PAGE_LIMIT,
    categoryTotal: filteredCategories.length,
    paginatedCategories,
    collectionSearch,
    setCollectionSearch: useCallback((q: string) => { setCollectionSearch(q); setCollectionOffset(0) }, []),
    collectionOffset,
    setCollectionOffset,
    collectionLimit: PAGE_LIMIT,
    collectionTotal: filteredCollections.length,
    paginatedCollections,
  }
}

export function useCategoryDetail(categoryId: string) {
  const [category, setCategory] = useState<ProductCategoryRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [products, setProducts] = useState<CategoryProductItem[]>([])
  const [productsTotal, setProductsTotal] = useState(0)
  const [productsOffset, setProductsOffset] = useState(0)
  const [productsLoading, setProductsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
      setProductsOffset(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const fetchCategory = useCallback(async () => {
    if (!categoryId) return
    setLoading(true)
    setLoadError(null)
    try {
      setCategory(await getCategoryDetailApi(categoryId))
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal memuat detail kategori produk."
      )
    } finally {
      setLoading(false)
    }
  }, [categoryId])

  const fetchProducts = useCallback(async () => {
    if (!categoryId) return
    setProductsLoading(true)
    try {
      const res = await listCategoryProductsApi(categoryId, {
        limit: PAGE_LIMIT,
        offset: productsOffset,
        q: debouncedQuery,
      })
      setProducts(res.products)
      setProductsTotal(res.count)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memuat produk dalam kategori."
      )
    } finally {
      setProductsLoading(false)
    }
  }, [categoryId, productsOffset, debouncedQuery])

  useEffect(() => {
    void fetchCategory()
  }, [fetchCategory])

  useEffect(() => {
    void fetchProducts()
  }, [fetchProducts])

  const saveInfo = useCallback(
    async (payload: UpdateCategoryInput) => {
      if (!category) return
      setSaving(true)
      try {
        const updated = await updateCategoryApi(category.id, payload)
        setCategory((prev) => (prev ? { ...prev, ...updated } : updated))
        toast.success("Informasi kategori berhasil diperbarui.")
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Gagal memperbarui informasi kategori."
        )
      } finally {
        setSaving(false)
      }
    },
    [category]
  )

  const deleteCurrent = useCallback(async () => {
    if (!category) return false
    setSaving(true)
    try {
      await deleteCategoryApi(category.id)
      toast.success("Kategori produk berhasil dihapus.")
      navigateAdmin("/app/interdispo-categories")
      return true
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus kategori produk."
      )
      return false
    } finally {
      setSaving(false)
    }
  }, [category])

  return {
    category,
    loading,
    loadError,
    setLoadError,
    saving,
    products,
    productsTotal,
    productsOffset,
    setProductsOffset,
    productsLimit: PAGE_LIMIT,
    productsLoading,
    searchQuery,
    setSearchQuery,
    saveInfo,
    deleteCurrent,
  }
}

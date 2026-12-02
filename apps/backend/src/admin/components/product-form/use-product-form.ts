import type { ChangeEvent, DragEvent, FormEvent } from "react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import {
  buildProductPayloads,
  extractProductInitialData,
} from "./build-product-payload"
import {
  CATALOG_PRODUCTS_ROUTE,
  INITIAL_PRODUCT_FIELDS,
  STERILITY_PRESETS,
  computeProductChecklist,
  slugifyHandle,
  uid,
} from "./constants"
import {
  createQuickAkdRecord,
  fetchProductDetail,
  fetchProductReferences,
  saveProductRecord,
  syncProductVariants,
  uploadProductImages,
} from "./product-form-api"
import type {
  InventoryItemOption,
  MasterAkdRecord,
  ProductCategoryOption,
  ProductCollectionOption,
  ProductFormBanner,
  ProductFormFields,
  ProductFormProps,
  QuickAkdState,
  SpecRow,
  UpdateProductField,
  VariantRow,
} from "./types"

/** Context passed to `afterSave` so callers can sync data that lives outside the product payload. */
export interface ProductSaveContext {
  multiVariant: boolean
  variantRows: VariantRow[]
  singleVariantId?: string
  fields: ProductFormFields
}

export function useProductForm({
  mode,
  productId,
  afterSave,
}: ProductFormProps & { afterSave?: (savedProductId: string, ctx: ProductSaveContext) => Promise<unknown> }) {
  const isEdit = mode === "edit"

  const [initializing, setInitializing] = useState(isEdit)
  const [savingStatus, setSavingStatus] = useState<"published" | "draft" | null>(null)
  const [banner, setBanner] = useState<ProductFormBanner | null>(null)

  const [categories, setCategories] = useState<ProductCategoryOption[]>([])
  const [collections, setCollections] = useState<ProductCollectionOption[]>([])
  const [inventoryItems, setInventoryItems] = useState<InventoryItemOption[]>([])
  const [akdOptions, setAkdOptions] = useState<MasterAkdRecord[]>([])
  const [defaultSalesChannelId, setDefaultSalesChannelId] = useState<string | null>(null)
  const [defaultShippingProfileId, setDefaultShippingProfileId] = useState<string | null>(null)

  const [fields, setFields] = useState<ProductFormFields>(INITIAL_PRODUCT_FIELDS)
  const [handleTouched, setHandleTouched] = useState(isEdit)
  const [preservedMetadata, setPreservedMetadata] = useState<Record<string, unknown>>({})

  const [images, setImages] = useState<string[]>([])
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({})
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [urlFallback, setUrlFallback] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [multiVariant, setMultiVariant] = useState(false)
  const [inventorySearch, setInventorySearch] = useState("")
  const [singleVariantId, setSingleVariantId] = useState<string | undefined>(undefined)
  const [singleVariantMetadata, setSingleVariantMetadata] = useState<Record<string, unknown>>({})
  const [variantRows, setVariantRows] = useState<VariantRow[]>([
    { localId: uid("var"), title: "Standar", skuMode: "manual", sku: "", price: "", compareAtPrice: "" },
  ])
  const [originalVariantIds, setOriginalVariantIds] = useState<string[]>([])

  const [quickAkd, setQuickAkd] = useState<QuickAkdState>({
    open: false,
    number: "",
    jenis: "AKD",
    name: "",
    expiry: "",
    saving: false,
    error: null,
  })
  const [specs, setSpecs] = useState<SpecRow[]>([{ localId: uid("spec"), label: "", value: "" }])

  const updateField: UpdateProductField = useCallback((key, value) => {
    setFields((prev) => ({ ...prev, [key]: value }))
  }, [])

  useEffect(() => {
    let active = true
    void fetchProductReferences().then((refs) => {
      if (!active) return
      setCategories(refs.categories)
      setCollections(refs.collections)
      setInventoryItems(refs.inventoryItems)
      setAkdOptions(refs.akdOptions)
      setDefaultSalesChannelId(refs.defaultSalesChannelId)
      setDefaultShippingProfileId(refs.defaultShippingProfileId)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!isEdit || !productId) return
    let active = true
    async function loadProduct() {
      setInitializing(true)
      setBanner(null)
      try {
        const prod = await fetchProductDetail(productId!)
        if (!active) return
        const d = extractProductInitialData(prod)
        setPreservedMetadata(d.meta)
        setFields(d.fields)
        setHandleTouched(true)
        setImages(d.images)
        setOriginalVariantIds(d.originalVariantIds)
        setMultiVariant(d.multiVariant)
        if (d.multiVariant && d.variantRows) {
          setVariantRows(d.variantRows)
        } else {
          setSingleVariantId(d.singleVariantId)
          setSingleVariantMetadata(d.singleVariantMetadata)
        }
        setSpecs(d.specs)
      } catch (err) {
        if (active) {
          setBanner({
            type: "error",
            message: err instanceof Error ? err.message : "Gagal memuat data produk.",
          })
        }
      } finally {
        if (active) setInitializing(false)
      }
    }
    void loadProduct()
    return () => {
      active = false
    }
  }, [isEdit, productId])

  const handleTitleChange = (value: string) => {
    setFields((prev) => ({
      ...prev,
      title: value,
      handle: !isEdit && !handleTouched ? slugifyHandle(value) : prev.handle,
    }))
  }

  const handleHandleChange = (value: string) => {
    setHandleTouched(true)
    updateField("handle", slugifyHandle(value))
  }

  const uploadFiles = useCallback(async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"))
    if (files.length === 0) {
      setUploadError("Pilih file gambar berformat JPG, PNG, atau WebP.")
      return
    }
    setUploading(true)
    setUploadError(null)
    try {
      const uploaded = await uploadProductImages(files)
      setImages((prev) => {
        const next = [...prev]
        for (const u of uploaded) if (!next.includes(u)) next.push(u)
        return next
      })
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Gagal mengunggah foto produk.")
    } finally {
      setUploading(false)
    }
  }, [])

  const onFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void uploadFiles(e.target.files)
      e.target.value = ""
    }
  }

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void uploadFiles(e.dataTransfer.files)
    }
  }

  const addImageUrlFallback = () => {
    const trimmed = urlFallback.trim()
    if (!trimmed) return
    if (!images.includes(trimmed)) setImages((prev) => [...prev, trimmed])
    setUrlFallback("")
  }

  const setAsPrimaryImage = (index: number) => {
    if (index <= 0 || index >= images.length) return
    setImages((prev) => [prev[index], ...prev.filter((_, i) => i !== index)])
  }

  const removeImage = (index: number) =>
    setImages((prev) => prev.filter((_, i) => i !== index))

  const filteredInventory = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase()
    if (!q) return inventoryItems
    return inventoryItems.filter(
      (item) =>
        (item.sku || "").toLowerCase().includes(q) ||
        (item.title || "").toLowerCase().includes(q)
    )
  }, [inventoryItems, inventorySearch])

  const updateVariantRow = (localId: string, patch: Partial<VariantRow>) => {
    setVariantRows((prev) =>
      prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row))
    )
  }

  const addVariantRow = () => {
    setVariantRows((prev) => [
      ...prev,
      { localId: uid("var"), title: "", skuMode: "manual", sku: "", price: "", compareAtPrice: "" },
    ])
  }

  const removeVariantRow = (localId: string) => {
    setVariantRows((prev) => (prev.length > 1 ? prev.filter((r) => r.localId !== localId) : prev))
  }

  const toggleMultiVariant = (checked: boolean) => {
    setMultiVariant(checked)
    if (
      checked &&
      variantRows.length === 1 &&
      !variantRows[0].sku &&
      !variantRows[0].price &&
      (fields.singleSku || fields.singlePrice || fields.compareAtPrice)
    ) {
      setVariantRows([
        {
          localId: variantRows[0].localId,
          existingId: singleVariantId,
          title: "Standar",
          skuMode: fields.singleSkuMode,
          sku: fields.singleSku,
          price: fields.singlePrice,
          compareAtPrice: fields.compareAtPrice,
          preservedMetadata: singleVariantMetadata,
        },
      ])
    } else if (!checked && variantRows.length >= 1) {
      setFields((prev) => ({
        ...prev,
        singlePrice: prev.singlePrice || variantRows[0].price,
        singleSku: prev.singleSku || variantRows[0].sku,
        compareAtPrice: prev.compareAtPrice || variantRows[0].compareAtPrice,
      }))
    }
  }

  const handleQuickAddAkd = async () => {
    setQuickAkd((prev) => ({ ...prev, error: null }))
    const num = quickAkd.number.trim()
    const prodName = quickAkd.name.trim() || fields.title.trim()
    if (!num) {
      setQuickAkd((prev) => ({
        ...prev,
        error: "Nomor izin edar wajib diisi (contoh: AKD 20403310123).",
      }))
      return
    }
    if (!prodName) {
      setQuickAkd((prev) => ({ ...prev, error: "Nama produk izin edar wajib diisi." }))
      return
    }
    setQuickAkd((prev) => ({ ...prev, saving: true }))
    try {
      const created = await createQuickAkdRecord({
        nomor_izin: num,
        jenis: quickAkd.jenis,
        nama_produk: prodName,
        masa_berlaku: quickAkd.expiry || null,
      })
      setAkdOptions((prev) => [
        created,
        ...prev.filter((x) => x.nomor_izin !== created.nomor_izin),
      ])
      updateField("nieAkdAkl", created.nomor_izin)
      setQuickAkd({
        open: false,
        number: "",
        jenis: "AKD",
        name: "",
        expiry: "",
        saving: false,
        error: null,
      })
    } catch (err) {
      setQuickAkd((prev) => ({
        ...prev,
        saving: false,
        error: err instanceof Error ? err.message : "Gagal menambahkan Nomor Izin Edar.",
      }))
    }
  }

  const updateSpecRow = (localId: string, patch: Partial<SpecRow>) => {
    setSpecs((prev) => prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row)))
  }

  const addSpecRow = () =>
    setSpecs((prev) => [...prev, { localId: uid("spec"), label: "", value: "" }])

  const removeSpecRow = (localId: string) => {
    setSpecs((prev) =>
      prev.length > 1
        ? prev.filter((r) => r.localId !== localId)
        : [{ localId: uid("spec"), label: "", value: "" }]
    )
  }

  const checklist = useMemo(
    () => computeProductChecklist(fields, images, multiVariant, variantRows, specs),
    [fields, images, multiVariant, variantRows, specs]
  )

  const sterilityOptions = useMemo(
    () =>
      fields.sterilitas && !STERILITY_PRESETS.includes(fields.sterilitas)
        ? [fields.sterilitas, ...STERILITY_PRESETS]
        : STERILITY_PRESETS,
    [fields.sterilitas]
  )

  const submitProduct = async (targetStatus: "published" | "draft") => {
    setBanner(null)
    const built = buildProductPayloads({
      targetStatus,
      fields,
      images,
      multiVariant,
      singleVariantId,
      singleVariantMetadata,
      variantRows,
      specs,
      preservedMetadata,
      categories,
      defaultSalesChannelId,
      defaultShippingProfileId,
    })

    if (!built.ok) {
      setBanner({ type: "error", message: built.error })
      return
    }

    setSavingStatus(targetStatus)
    try {
      if (!isEdit) {
        const newId = await saveProductRecord("/admin/products", built.createPayload, "Gagal menyimpan produk")
        if (newId && afterSave) await afterSave(newId, { multiVariant, variantRows, singleVariantId, fields })
        setBanner({
          type: "success",
          message:
            targetStatus === "published"
              ? "Produk berhasil diterbitkan! Mengarahkan ke daftar produk..."
              : "Produk berhasil disimpan sebagai Draft.",
        })
        setTimeout(() => navigateAdmin(CATALOG_PRODUCTS_ROUTE), 700)
      } else {
        await saveProductRecord(
          `/admin/products/${encodeURIComponent(productId!)}`,
          built.updatePayload,
          "Gagal memperbarui produk"
        )
        await syncProductVariants(productId!, built.activeVariants, originalVariantIds)
        if (afterSave) await afterSave(productId!, { multiVariant, variantRows, singleVariantId, fields })
        setBanner({
          type: "success",
          message:
            targetStatus === "published"
              ? "Perubahan produk berhasil disimpan dan diterbitkan."
              : "Perubahan produk berhasil disimpan sebagai Draft.",
        })
      }
    } catch (err) {
      setBanner({
        type: "error",
        message: err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan produk.",
      })
    } finally {
      setSavingStatus(null)
    }
  }

  const onFormSubmit = (e: FormEvent) => {
    e.preventDefault()
    void submitProduct("published")
  }

  return {
    isEdit, initializing, savingStatus, banner, setBanner,
    fields, updateField, handleTitleChange, handleHandleChange,
    categories, collections, inventoryItems, filteredInventory, akdOptions,
    images, brokenImages, setBrokenImages, uploading, uploadError,
    isDragging, setIsDragging, urlFallback, setUrlFallback, fileInputRef,
    onFileInputChange, onDrop, addImageUrlFallback, setAsPrimaryImage, removeImage,
    multiVariant, toggleMultiVariant, inventorySearch, setInventorySearch,
    variantRows, singleVariantId, updateVariantRow, addVariantRow, removeVariantRow,
    sterilityOptions, quickAkd, setQuickAkd, handleQuickAddAkd,
    specs, updateSpecRow, addSpecRow, removeSpecRow,
    checklist, submitProduct, onFormSubmit,
  }
}

import "../../styles/interdispo-admin.css"
import { navigateAdmin } from "../../lib/admin-navigation"
import {
  AdminFeedbackBanner,
  ArrowLeftIcon,
  ShieldCheckIcon,
  SpinnerIcon,
} from "../ui"
import { BasicInfoSection } from "./basic-info-section"
import { CARD_STYLE, CATALOG_PRODUCTS_ROUTE } from "./constants"
import { MediaGallerySection } from "./media-gallery-section"
import { PublishChecklistSidebar } from "./publish-checklist-sidebar"
import { SpecsComplianceSection } from "./specs-compliance-section"
import type { ProductFormProps } from "./types"
import { useProductForm } from "./use-product-form"
import { VariantsPricingSection } from "./variants-pricing-section"

export type { ProductFormProps } from "./types"

export function ProductForm({ mode, productId }: ProductFormProps) {
  const form = useProductForm({ mode, productId })

  if (form.initializing) {
    return (
      <div className="w-full py-16 flex flex-col items-center justify-center gap-3">
        <SpinnerIcon className="w-7 h-7 animate-spin text-blue-600" />
        <p className="text-sm font-medium" style={{ color: "var(--id-text-muted)" }}>
          Memuat detail produk...
        </p>
      </div>
    )
  }

  const goBackToCatalog = () => navigateAdmin(CATALOG_PRODUCTS_ROUTE)

  return (
    <form
      onSubmit={form.onFormSubmit}
      className="w-full flex flex-col gap-y-5 pb-12"
    >
      <div
        className="rounded-xl border px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm"
        style={CARD_STYLE}
      >
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={goBackToCatalog}
            className="mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors hover:opacity-85"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
            title="Kembali ke Semua Produk"
          >
            <ArrowLeftIcon className="w-4 h-4" />
          </button>
          <div>
            <h1
              className="text-xl font-extrabold tracking-tight"
              style={{ color: "var(--id-heading)" }}
            >
              {form.isEdit ? "Edit Produk" : "Tambah Produk Baru"}
            </h1>
            <p className="text-xs mt-0.5" style={{ color: "var(--id-text-muted)" }}>
              {form.isEdit
                ? "Perbarui informasi produk, harga, SKU, legalitas izin edar, dan spesifikasi storefront."
                : "Lengkapi seluruh informasi produk dalam satu halaman yang ringkas dan siap tayang."}
            </p>
          </div>
        </div>
        <div
          className="flex items-center gap-2 text-xs font-medium"
          style={{ color: "var(--id-text-muted)" }}
        >
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold"
            style={{
              backgroundColor: "var(--id-badge-teal-bg)",
              borderColor: "var(--id-badge-teal-border)",
              color: "var(--id-teal)",
            }}
          >
            <ShieldCheckIcon className="w-3.5 h-3.5" />
            Kelengkapan: {form.checklist.percent}%
          </span>
        </div>
      </div>

      {form.banner ? (
        <AdminFeedbackBanner
          type={form.banner.type}
          message={form.banner.message}
          onClose={() => form.setBanner(null)}
        />
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <div className="flex flex-col gap-6 min-w-0">
          <BasicInfoSection
            fields={form.fields}
            onFieldChange={form.updateField}
            onTitleChange={form.handleTitleChange}
            onHandleChange={form.handleHandleChange}
          />

          <MediaGallerySection
            images={form.images}
            brokenImages={form.brokenImages}
            onMarkBroken={(url) =>
              form.setBrokenImages((prev) => ({ ...prev, [url]: true }))
            }
            uploading={form.uploading}
            uploadError={form.uploadError}
            isDragging={form.isDragging}
            onDragChange={form.setIsDragging}
            urlFallback={form.urlFallback}
            onUrlFallbackChange={form.setUrlFallback}
            fileInputRef={form.fileInputRef}
            onFileInputChange={form.onFileInputChange}
            onDrop={form.onDrop}
            onAddImageUrlFallback={form.addImageUrlFallback}
            onSetPrimaryImage={form.setAsPrimaryImage}
            onRemoveImage={form.removeImage}
          />

          <VariantsPricingSection
            fields={form.fields}
            onFieldChange={form.updateField}
            multiVariant={form.multiVariant}
            onToggleMultiVariant={form.toggleMultiVariant}
            inventorySearch={form.inventorySearch}
            onInventorySearchChange={form.setInventorySearch}
            inventoryItems={form.inventoryItems}
            filteredInventory={form.filteredInventory}
            variantRows={form.variantRows}
            onUpdateVariantRow={form.updateVariantRow}
            onAddVariantRow={form.addVariantRow}
            onRemoveVariantRow={form.removeVariantRow}
          />

          <SpecsComplianceSection
            fields={form.fields}
            onFieldChange={form.updateField}
            categories={form.categories}
            collections={form.collections}
            akdOptions={form.akdOptions}
            sterilityOptions={form.sterilityOptions}
            quickAkd={form.quickAkd}
            onQuickAkdChange={form.setQuickAkd}
            onQuickAddAkd={() => void form.handleQuickAddAkd()}
            specs={form.specs}
            onUpdateSpecRow={form.updateSpecRow}
            onAddSpecRow={form.addSpecRow}
            onRemoveSpecRow={form.removeSpecRow}
          />
        </div>

        <PublishChecklistSidebar
          checklist={form.checklist}
          isEdit={form.isEdit}
          savingStatus={form.savingStatus}
          onSaveDraft={() => void form.submitProduct("draft")}
          onCancel={goBackToCatalog}
        />
      </div>
    </form>
  )
}

export default ProductForm

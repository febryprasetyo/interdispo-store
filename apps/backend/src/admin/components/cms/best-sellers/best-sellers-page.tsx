import { RoutePermissionGuard } from "../../rbac/route-permission-guard"
import { StarIcon } from "../../ui"
import { CmsPageShell, CmsSaveBar, usePickedProducts } from "../shared"
import { BestSellersPreview } from "./best-sellers-preview"
import { BestSellersProductsCard } from "./best-sellers-products-card"
import { BestSellersSettingsCard } from "./best-sellers-settings-card"
import { useBestSellers } from "./use-best-sellers"

function BestSellersContent() {
  const s = useBestSellers()
  const products = usePickedProducts(s.draft?.productIds ?? [])
  const disabled = !s.canEdit || s.saving

  return (
    <CmsPageShell
      badge="Konten Storefront"
      icon={<StarIcon className="w-4 h-4" />}
      title="Produk Terlaris"
      subtitle="Atur slider Produk Terlaris di beranda storefront: tampilkan otomatis berdasarkan penjualan atau kurasi manual."
      actions={
        <CmsSaveBar
          isDirty={s.isDirty}
          saving={s.saving}
          canEdit={s.canEdit}
          onSave={() => void s.handleSave()}
          onReset={s.resetDraft}
        />
      }
      feedback={s.feedback}
      onCloseFeedback={() => s.setFeedback(null)}
      canEdit={s.canEdit}
      loading={s.loading}
      loadError={s.loadError}
      onRetry={() => void s.reload()}
      updatedAt={s.updatedAt}
      updatedBy={s.updatedBy}
      editor={
        s.draft ? (
          <>
            <BestSellersSettingsCard value={s.draft} disabled={disabled} onChange={s.updateDraft} />
            <BestSellersProductsCard value={s.draft} disabled={disabled} products={products} onChange={s.updateDraft} />
          </>
        ) : null
      }
      preview={s.draft ? <BestSellersPreview value={s.draft} products={products} /> : undefined}
    />
  )
}

export function BestSellersPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.storefront_cms">
      <BestSellersContent />
    </RoutePermissionGuard>
  )
}

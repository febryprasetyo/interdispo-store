import "../../../styles/interdispo-admin.css"
import { BestDealsPreview } from "../../../components/cms/best-deals/best-deals-preview"
import { BestDealsProductsCard } from "../../../components/cms/best-deals/best-deals-products-card"
import { BestDealsSettingsCard } from "../../../components/cms/best-deals/best-deals-settings-card"
import { type BestDealsConfig, CmsSectionPage, type CmsSectionRenderArgs, usePickedProducts } from "../../../components/cms/shared"
import { StarIcon } from "../../../components/ui"

function BestDealsEditor({ draft, disabled, update }: CmsSectionRenderArgs<"best_deals">) {
  const products = usePickedProducts(draft.productIds)
  return (
    <>
      <BestDealsSettingsCard value={draft} disabled={disabled} onChange={update} />
      <BestDealsProductsCard value={draft} disabled={disabled} products={products} onChange={update} />
    </>
  )
}

function BestDealsPreviewPanel({ draft }: { draft: BestDealsConfig }) {
  const products = usePickedProducts(draft.productIds)
  return <BestDealsPreview value={draft} products={products} />
}

export default function CmsBestDealsPage() {
  return (
    <CmsSectionPage
      sectionKey="best_deals"
      icon={<StarIcon className="w-4 h-4" />}
      title="Penawaran Spesial"
      subtitle="Atur bagian promo di beranda: pilih produk manual atau otomatis, lengkap dengan hitung mundur."
      renderEditor={(args) => <BestDealsEditor {...args} />}
      renderPreview={(draft) => <BestDealsPreviewPanel draft={draft} />}
    />
  )
}

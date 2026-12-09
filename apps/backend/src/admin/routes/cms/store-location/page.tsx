import "../../../styles/interdispo-admin.css"
import { CmsSectionPage } from "../../../components/cms/shared"
import {
  CsHoursSection,
  LocationHeaderSection,
  TrustGuaranteesSection,
  WarehouseCardSection,
} from "../../../components/cms/store-location/location-sections"
import { FaqSectionEditor } from "../../../components/cms/store-location/faq-section-editor"
import { StoreLocationPreview } from "../../../components/cms/store-location/store-location-preview"
import { MapPin } from "../../../components/ui"

export default function CmsStoreLocationPage() {
  return (
    <CmsSectionPage
      sectionKey="store_location"
      icon={<MapPin className="w-4 h-4" />}
      title="Lokasi Toko & Layanan Pelanggan"
      subtitle="Kelola halaman /lokasi-toko sekaligus kontak WhatsApp, email, dan jam operasional yang dipakai di seluruh storefront."
      renderEditor={(args) => (
        <>
          <LocationHeaderSection value={args.draft} disabled={args.disabled} onChange={args.update} />
          <WarehouseCardSection value={args.draft} disabled={args.disabled} onChange={args.update} />
          <CsHoursSection value={args.draft} disabled={args.disabled} onChange={args.update} />
          <TrustGuaranteesSection value={args.draft} disabled={args.disabled} onChange={args.update} />
          <FaqSectionEditor value={args.draft} disabled={args.disabled} onChange={args.update} />
        </>
      )}
      renderPreview={(draft) => <StoreLocationPreview value={draft} />}
    />
  )
}

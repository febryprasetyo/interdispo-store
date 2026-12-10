import "../../../styles/interdispo-admin.css"
import { CmsSectionPage, CmsSectionTabs } from "../../../components/cms/shared"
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
      title="Lokasi & Kontak"
      subtitle="Kelola halaman /lokasi-toko sekaligus kontak WhatsApp, email, dan jam operasional yang dipakai di seluruh storefront."
      renderEditor={(args) => (
        <CmsSectionTabs
          issues={args.issues}
          tabs={[
            { key: "header", label: "Header", pathPrefixes: ["header"], content: <LocationHeaderSection value={args.draft} disabled={args.disabled} onChange={args.update} /> },
            { key: "gudang", label: "Gudang", pathPrefixes: ["warehouseCard"], content: <WarehouseCardSection value={args.draft} disabled={args.disabled} issues={args.issues} onChange={args.update} /> },
            { key: "cs", label: "Layanan CS", pathPrefixes: ["csCard"], content: <CsHoursSection value={args.draft} disabled={args.disabled} issues={args.issues} onChange={args.update} /> },
            { key: "jaminan", label: "Jaminan", pathPrefixes: ["guaranteesSection"], content: <TrustGuaranteesSection value={args.draft} disabled={args.disabled} issues={args.issues} onChange={args.update} /> },
            { key: "faq", label: "FAQ", pathPrefixes: ["faqSection"], content: <FaqSectionEditor value={args.draft} disabled={args.disabled} issues={args.issues} onChange={args.update} /> },
          ]}
        />
      )}
      renderPreview={(draft) => <StoreLocationPreview value={draft} />}
    />
  )
}

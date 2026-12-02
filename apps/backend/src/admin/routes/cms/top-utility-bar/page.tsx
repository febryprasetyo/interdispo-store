import "../../../styles/interdispo-admin.css"
import { CmsSectionPage } from "../../../components/cms/shared"
import { TopUtilityBarEditor } from "../../../components/cms/top-utility-bar/top-utility-bar-editor"
import { TopUtilityBarPreview } from "../../../components/cms/top-utility-bar/top-utility-bar-preview"
import { ListCheckbox } from "../../../components/ui"

export default function CmsTopUtilityBarPage() {
  return (
    <CmsSectionPage
      sectionKey="top_utility_bar"
      icon={<ListCheckbox className="w-4 h-4" />}
      title="Bilah Informasi Atas"
      subtitle="Atur bilah informasi paling atas storefront: pesan layanan, tampilan per ukuran layar, dan label status."
      renderEditor={({ draft, disabled, update }) => <TopUtilityBarEditor value={draft} disabled={disabled} onChange={update} />}
      renderPreview={(draft) => <TopUtilityBarPreview value={draft} />}
    />
  )
}

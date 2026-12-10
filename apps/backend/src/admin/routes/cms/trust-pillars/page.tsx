import "../../../styles/interdispo-admin.css"
import { CmsSectionPage, itemIndexesWithIssues } from "../../../components/cms/shared"
import { TrustPillarsEditor } from "../../../components/cms/trust-pillars/trust-pillars-editor"
import { TrustPillarsPreview } from "../../../components/cms/trust-pillars/trust-pillars-preview"
import { ShieldCheck } from "../../../components/ui"

export default function CmsTrustPillarsPage() {
  return (
    <CmsSectionPage
      sectionKey="trust_pillars"
      icon={<ShieldCheck className="w-4 h-4" />}
      title="Keunggulan Toko"
      subtitle="Kelola 4 kartu keunggulan layanan yang tampil tepat di bawah banner utama beranda."
      renderEditor={({ draft, disabled, issues, update }) => (
        <TrustPillarsEditor value={draft} disabled={disabled} errorIndexes={itemIndexesWithIssues(issues, "items")} onChange={update} />
      )}
      renderPreview={(draft) => <TrustPillarsPreview value={draft} />}
    />
  )
}

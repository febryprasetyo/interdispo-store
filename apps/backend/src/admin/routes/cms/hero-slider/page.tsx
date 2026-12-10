import { useState } from "react"
import "../../../styles/interdispo-admin.css"
import { HeroSlideEditor } from "../../../components/cms/hero-slider/hero-slide-editor"
import { HeroSliderPreview } from "../../../components/cms/hero-slider/hero-slider-preview"
import { CmsPageShell, CmsSaveBar, itemIndexesWithIssues, useCmsSection } from "../../../components/cms/shared"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import { MediaPlay } from "../../../components/ui"

function HeroSliderContent() {
  const section = useCmsSection("hero_slider")
  const [activeIndex, setActiveIndex] = useState(0)
  const { draft } = section

  return (
    <CmsPageShell
      badge="Tampilan Toko"
      icon={<MediaPlay className="w-4 h-4" />}
      title="Banner Utama"
      subtitle="Atur banner gambar penuh beranda (rasio 2:1 — 1600 × 800 px): urutan, gambar, tautan klik, dan durasi slide."
      actions={
        <CmsSaveBar
          isDirty={section.isDirty}
          saving={section.saving}
          canEdit={section.canEdit}
          onSave={() => void section.handleSave()}
          onReset={section.resetDraft}
        />
      }
      feedback={section.feedback}
      onCloseFeedback={() => section.setFeedback(null)}
      canEdit={section.canEdit}
      loading={section.loading}
      loadError={section.loadError}
      onRetry={() => void section.reload()}
      updatedAt={section.updatedAt}
      updatedBy={section.updatedBy}
      editor={
        draft ? (
          <HeroSlideEditor
            value={draft}
            disabled={!section.canEdit}
            errorIndexes={itemIndexesWithIssues(section.issues, "slides")}
            onChange={section.updateDraft}
            activeIndex={activeIndex}
            onSelect={setActiveIndex}
          />
        ) : null
      }
      preview={draft ? <HeroSliderPreview value={draft} activeIndex={activeIndex} onSelect={setActiveIndex} /> : null}
    />
  )
}

export default function CmsHeroSliderPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.storefront_cms">
      <HeroSliderContent />
    </RoutePermissionGuard>
  )
}

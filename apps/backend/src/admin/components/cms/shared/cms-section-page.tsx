import type { ReactNode } from "react"
import type { CmsSectionConfigMap, CmsSectionKey } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { RoutePermissionGuard } from "../../rbac/route-permission-guard"
import { CmsPageShell, CmsSaveBar } from "./cms-page-shell"
import type { CmsIssue } from "./cms-issues"
import { useCmsSection } from "./use-cms-section"

export interface CmsSectionRenderArgs<K extends CmsSectionKey> {
  draft: CmsSectionConfigMap[K]
  disabled: boolean
  issues: CmsIssue[]
  update: (updater: (cur: CmsSectionConfigMap[K]) => CmsSectionConfigMap[K]) => void
}

interface CmsSectionPageProps<K extends CmsSectionKey> {
  sectionKey: K
  badge?: string
  icon?: ReactNode
  title: string
  subtitle: string
  renderEditor: (args: CmsSectionRenderArgs<K>) => ReactNode
  renderPreview?: (draft: CmsSectionConfigMap[K]) => ReactNode
}

function CmsSectionPageContent<K extends CmsSectionKey>(props: CmsSectionPageProps<K>) {
  const section = useCmsSection(props.sectionKey)
  const { draft } = section
  return (
    <CmsPageShell
      badge={props.badge ?? "Tampilan Toko"}
      icon={props.icon}
      title={props.title}
      subtitle={props.subtitle}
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
      editor={draft ? props.renderEditor({ draft, disabled: !section.canEdit, issues: section.issues, update: section.updateDraft }) : null}
      preview={draft && props.renderPreview ? props.renderPreview(draft) : undefined}
    />
  )
}

/** One-line CMS page: RBAC guard + load/save state + header/save bar + editor/preview layout. */
export function CmsSectionPage<K extends CmsSectionKey>(props: CmsSectionPageProps<K>) {
  return (
    <RoutePermissionGuard requiredPermission="module.storefront_cms">
      <CmsSectionPageContent {...props} />
    </RoutePermissionGuard>
  )
}

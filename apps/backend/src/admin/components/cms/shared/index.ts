export * from "./cms-api"
export { itemIndexesWithIssues, tabForIssues } from "./cms-issues"
export type { CmsIssue, CmsIssueTab } from "./cms-issues"
export { useCmsSection } from "./use-cms-section"
export type { CmsFeedback, UseCmsSectionResult } from "./use-cms-section"
export {
  CmsAddButton,
  CmsColorField,
  CmsFieldShell,
  CmsSelectField,
  CmsStatusPill,
  CmsTextField,
  cmsInputClass,
  cmsInputStyle,
  moveItem,
  resequence,
  sortBySortOrder,
} from "./cms-form-controls"
export { CmsListEditor } from "./cms-list-editor"
export type { CmsListEditorProps, CmsListRowSummary } from "./cms-list-editor"
export { CmsIcon, CmsIconPicker, CMS_ICON_OPTIONS } from "./cms-icon-picker"
export { CmsImageField } from "./cms-image-field"
export { CmsRowThumb } from "./cms-row-thumb"
export type { CmsRowThumbProps } from "./cms-row-thumb"
export { CmsProductPickerModal } from "./cms-product-picker-modal"
export { CmsSectionTabs } from "./cms-section-tabs"
export type { CmsSectionTab, CmsSectionTabsProps } from "./cms-section-tabs"
export { CmsPageShell, CmsSaveBar } from "./cms-page-shell"

export const BRAND_COLOR_PRESETS = [
  { value: "#014EA2", label: "Interdispo Blue" },
  { value: "#EEF5FC", label: "Biru Lembut" },
  { value: "#048987", label: "Clinical Teal" },
  { value: "#01244D", label: "Deep Navy" },
]
export { CmsSectionPage } from "./cms-section-page"
export type { CmsSectionRenderArgs } from "./cms-section-page"
export { usePickedProducts } from "./use-picked-products"

// Type re-exports for route files: @medusajs/admin-vite-plugin cannot parse import attributes in routes/.
export type {
  BestDealsConfig,
  BestSellersConfig,
  CategoryShowcaseConfigItem,
  CmsOverviewResponse,
  EdukasiSettingsConfig,
  StaticPageRecord,
  StaticPageStatus,
  StaticPageUpsertPayload,
  StoreBadgeConfigItem,
  StoreBrandingPoliciesConfig,
  StoreConfigPayload,
  StoreMarketplaceConfigItem,
  StoreNavLinkItem,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

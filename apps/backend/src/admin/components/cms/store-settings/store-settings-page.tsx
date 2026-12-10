import { Button } from "@medusajs/ui"
import { useState } from "react"
import { RoutePermissionGuard } from "../../rbac/route-permission-guard"
import { AdminStatusBadge, BuildingStorefront } from "../../ui"
import { CmsPageShell, CmsSaveBar } from "../shared"
import { BrandingTab } from "./branding-tab"
import { BusinessRulesTab } from "./business-rules-tab"
import { NavigationTab } from "./navigation-tab"
import { PoliciesTab } from "./policies-tab"
import { type StoreSettingsTabKey, useStoreSettings } from "./use-store-settings"

const TABS: Array<{ key: StoreSettingsTabKey; label: string }> = [
  { key: "branding", label: "Brand & SEO Global" },
  { key: "navigation", label: "Navigasi & Footer" },
  { key: "businessRules", label: "Aturan Bisnis" },
  { key: "policies", label: "Kebijakan & WhatsApp" },
]

function StoreSettingsContent() {
  const s = useStoreSettings()
  const [activeTab, setActiveTab] = useState<StoreSettingsTabKey>("branding")
  const disabled = !s.canEdit || s.saving

  return (
    <CmsPageShell
      badge="Tampilan Toko"
      icon={<BuildingStorefront className="w-4 h-4" />}
      title="Identitas Toko, SEO & Footer"
      subtitle="Kelola identitas brand, logo, SEO, navigasi header/footer, kurir & marketplace, aturan bisnis, serta kebijakan halaman produk & unboxing."
      feedback={s.feedback}
      onCloseFeedback={() => s.setFeedback(null)}
      canEdit={s.canEdit}
      loading={s.loading}
      loadError={s.loadError}
      onRetry={() => void s.reload()}
      updatedBy={s.updatedBy}
      updatedAt={s.updatedAt}
      actions={
        <CmsSaveBar
          isDirty={s.isDirty}
          saving={s.saving}
          canEdit={s.canEdit}
          onSave={() => void s.handleSave()}
          onReset={s.resetDraft}
        />
      }
      editor={
        s.draft ? (
          <div className="flex flex-col gap-5">
            <div
              className="flex flex-wrap gap-2 p-1.5 rounded-xl"
              style={{
                backgroundColor: "var(--id-surface)",
                border: "1px solid var(--id-border)",
              }}
            >
              {TABS.map((tab) => {
                const active = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                    style={
                      active
                        ? { backgroundColor: "var(--id-primary)", color: "var(--id-on-primary)" }
                        : { backgroundColor: "transparent", color: "var(--id-text-muted)" }
                    }
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            <div hidden={activeTab !== "branding"}>
              <BrandingTab
                value={s.draft.storeBrandingPolicies.branding}
                disabled={disabled}
                onChange={(updater) =>
                  s.updateBrandingPolicies((cur) => ({ ...cur, branding: updater(cur.branding) }))
                }
              />
            </div>
            <div hidden={activeTab !== "navigation"}>
              <NavigationTab
                policies={s.draft.storeBrandingPolicies}
                storeConfig={s.draft.storeConfig}
                disabled={disabled}
                onChangePolicies={s.updateBrandingPolicies}
                onChangeConfig={s.updateStoreConfig}
              />
            </div>
            <div hidden={activeTab !== "businessRules"}>
              <BusinessRulesTab
                value={s.draft.storeBrandingPolicies.businessRules}
                disabled={disabled}
                onChange={(updater) =>
                  s.updateBrandingPolicies((cur) => ({
                    ...cur,
                    businessRules: updater(cur.businessRules),
                  }))
                }
              />
            </div>
            <div hidden={activeTab !== "policies"}>
              <PoliciesTab
                value={s.draft.storeBrandingPolicies.policies}
                disabled={disabled}
                onChange={(updater) =>
                  s.updateBrandingPolicies((cur) => ({ ...cur, policies: updater(cur.policies) }))
                }
              />
            </div>

            {s.isDirty && s.canEdit ? (
              <div
                className="sticky bottom-4 z-20 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg"
                style={{
                  backgroundColor: "var(--id-surface)",
                  border: "1px solid var(--id-badge-blue-border)",
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AdminStatusBadge tone="warning" label="Belum disimpan" />
                  <span className="text-xs font-medium" style={{ color: "var(--id-text)" }}>
                    Klik Simpan &amp; Publikasikan agar perubahan tampil di Storefront.
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="small"
                    disabled={s.saving}
                    onClick={s.resetDraft}
                  >
                    Batalkan
                  </Button>
                  <Button
                    size="small"
                    disabled={s.saving}
                    isLoading={s.saving}
                    onClick={() => void s.handleSave()}
                  >
                    Simpan &amp; Publikasikan
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null
      }
    />
  )
}

export function StoreSettingsPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.storefront_cms">
      <StoreSettingsContent />
    </RoutePermissionGuard>
  )
}

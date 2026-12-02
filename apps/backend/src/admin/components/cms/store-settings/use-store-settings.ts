import { useCallback, useEffect, useMemo, useState } from "react"
import type {
  StoreBrandingPoliciesConfig,
  StoreConfigPayload,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../../lib/admin-access"
import {
  CmsApiError,
  fetchAdminStoreSettings,
  saveAdminStoreSettings,
  type CmsFeedback,
} from "../shared"

export type StoreSettingsTabKey = "branding" | "navigation" | "businessRules" | "policies"

interface StoreSettingsEditableState {
  storeBrandingPolicies: StoreBrandingPoliciesConfig
  storeConfig: StoreConfigPayload
}

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

export function useStoreSettings() {
  const { can } = useAdminAccess()
  const canEdit = can("action.manage_storefront_cms")
  const [saved, setSaved] = useState<StoreSettingsEditableState | null>(null)
  const [draft, setDraft] = useState<StoreSettingsEditableState | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<CmsFeedback | null>(null)
  const [meta, setMeta] = useState<{ updatedBy: string | null; updatedAt: string | null }>({
    updatedBy: null,
    updatedAt: null,
  })

  const reload = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const res = await fetchAdminStoreSettings()
      const next: StoreSettingsEditableState = {
        storeBrandingPolicies: res.storeBrandingPolicies,
        storeConfig: res.storeConfig,
      }
      setSaved(clone(next))
      setDraft(clone(next))
      setMeta({ updatedBy: res.updatedBy ?? null, updatedAt: res.updatedAt ?? null })
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat pengaturan toko.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const isDirty = useMemo(
    () => draft !== null && saved !== null && JSON.stringify(draft) !== JSON.stringify(saved),
    [draft, saved]
  )

  const updateBrandingPolicies = useCallback(
    (updater: (cur: StoreBrandingPoliciesConfig) => StoreBrandingPoliciesConfig) => {
      setDraft((cur) =>
        cur ? { ...cur, storeBrandingPolicies: updater(clone(cur.storeBrandingPolicies)) } : cur
      )
    },
    []
  )

  const updateStoreConfig = useCallback(
    (updater: (cur: StoreConfigPayload) => StoreConfigPayload) => {
      setDraft((cur) => (cur ? { ...cur, storeConfig: updater(clone(cur.storeConfig)) } : cur))
    },
    []
  )

  const resetDraft = useCallback(() => {
    if (saved) setDraft(clone(saved))
    setFeedback(null)
  }, [saved])

  const handleSave = useCallback(async () => {
    if (!draft || !canEdit) return
    setSaving(true)
    setFeedback(null)
    try {
      const res = await saveAdminStoreSettings({
        storeBrandingPolicies: draft.storeBrandingPolicies,
        storeConfig: draft.storeConfig,
      })
      const next: StoreSettingsEditableState = {
        storeBrandingPolicies: res.storeBrandingPolicies,
        storeConfig: res.storeConfig,
      }
      setSaved(clone(next))
      setDraft(clone(next))
      setMeta({ updatedBy: res.updatedBy ?? null, updatedAt: res.updatedAt ?? null })
      setFeedback({ type: "success", text: "Pengaturan brand, navigasi, dan kebijakan toko berhasil disimpan." })
    } catch (err) {
      const text = err instanceof CmsApiError || err instanceof Error ? err.message : "Gagal menyimpan pengaturan."
      setFeedback({ type: "error", text })
    } finally {
      setSaving(false)
    }
  }, [canEdit, draft])

  return {
    draft,
    isDirty,
    loading,
    saving,
    loadError,
    feedback,
    setFeedback,
    canEdit,
    updatedBy: meta.updatedBy,
    updatedAt: meta.updatedAt,
    updateBrandingPolicies,
    updateStoreConfig,
    resetDraft,
    reload,
    handleSave,
  }
}

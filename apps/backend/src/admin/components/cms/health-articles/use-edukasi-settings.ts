import { useCallback, useEffect, useMemo, useState } from "react"
import type { EdukasiSettingsConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../../lib/admin-access"
import { CmsApiError, fetchAdminStoreSettings, saveAdminStoreSettings, type CmsFeedback } from "../shared"

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

export function useEdukasiSettings() {
  const { can } = useAdminAccess()
  const canEdit = can("action.manage_storefront_cms")
  const [saved, setSaved] = useState<EdukasiSettingsConfig | null>(null)
  const [draft, setDraft] = useState<EdukasiSettingsConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<CmsFeedback | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const data = await fetchAdminStoreSettings()
      setSaved(clone(data.edukasiSettings))
      setDraft(clone(data.edukasiSettings))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat pengaturan halaman edukasi.")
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

  const setField = useCallback((patch: Partial<EdukasiSettingsConfig>) => {
    setDraft((cur) => (cur ? { ...cur, ...patch } : cur))
  }, [])

  const resetDraft = useCallback(() => {
    if (saved) setDraft(clone(saved))
    setFeedback(null)
  }, [saved])

  const save = useCallback(async () => {
    if (!draft || !canEdit) return
    setSaving(true)
    setFeedback(null)
    try {
      const res = await saveAdminStoreSettings({ edukasiSettings: draft })
      setSaved(clone(res.edukasiSettings))
      setDraft(clone(res.edukasiSettings))
      setFeedback({ type: "success", text: "Pengaturan halaman /edukasi berhasil disimpan." })
    } catch (err) {
      const text = err instanceof CmsApiError || err instanceof Error ? err.message : "Gagal menyimpan pengaturan halaman."
      setFeedback({ type: "error", text })
    } finally {
      setSaving(false)
    }
  }, [draft, canEdit])

  return {
    canEdit,
    draft,
    isDirty,
    loading,
    saving,
    loadError,
    feedback,
    setFeedback,
    setField,
    resetDraft,
    reload,
    save,
  }
}

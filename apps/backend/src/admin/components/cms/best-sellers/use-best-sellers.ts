import { useCallback, useEffect, useMemo, useState } from "react"
import type { BestSellersConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../../lib/admin-access"
import { CmsApiError, fetchAdminStoreSettings, saveAdminStoreSettings, type CmsFeedback } from "../shared"

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

export function useBestSellers() {
  const { can } = useAdminAccess()
  const canEdit = can("action.manage_storefront_cms")
  const [saved, setSaved] = useState<BestSellersConfig | null>(null)
  const [draft, setDraft] = useState<BestSellersConfig | null>(null)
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
      const data = await fetchAdminStoreSettings()
      setSaved(clone(data.bestSellers))
      setDraft(clone(data.bestSellers))
      setMeta({ updatedBy: data.updatedBy ?? null, updatedAt: data.updatedAt ?? null })
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat konfigurasi Produk Terlaris.")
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

  const updateDraft = useCallback((updater: (cur: BestSellersConfig) => BestSellersConfig) => {
    setDraft((cur) => (cur ? updater(clone(cur)) : cur))
  }, [])

  const resetDraft = useCallback(() => {
    if (saved) setDraft(clone(saved))
    setFeedback(null)
  }, [saved])

  const handleSave = useCallback(async () => {
    if (!draft || !canEdit) return
    setSaving(true)
    setFeedback(null)
    try {
      const res = await saveAdminStoreSettings({ bestSellers: draft })
      setSaved(clone(res.bestSellers))
      setDraft(clone(res.bestSellers))
      setMeta({ updatedBy: res.updatedBy ?? null, updatedAt: res.updatedAt ?? null })
      setFeedback({ type: "success", text: "Konfigurasi Produk Terlaris tersimpan dan langsung tampil di Storefront." })
    } catch (err) {
      const text = err instanceof CmsApiError || err instanceof Error ? err.message : "Gagal menyimpan perubahan."
      setFeedback({ type: "error", text })
    } finally {
      setSaving(false)
    }
  }, [draft, canEdit])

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
    updateDraft,
    resetDraft,
    reload,
    handleSave,
  }
}

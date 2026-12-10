import { useCallback, useEffect, useMemo, useState } from "react"
import type { CmsSectionConfigMap, CmsSectionKey } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../../lib/admin-access"
import { CmsApiError, fetchCmsSection, saveCmsSection } from "./cms-api"
import type { CmsIssue } from "./cms-issues"

export interface CmsFeedback {
  type: "success" | "error" | "info" | "warning"
  text: string
}

export interface UseCmsSectionResult<K extends CmsSectionKey> {
  draft: CmsSectionConfigMap[K] | null
  isDirty: boolean
  loading: boolean
  saving: boolean
  loadError: string | null
  feedback: CmsFeedback | null
  issues: CmsIssue[]
  setFeedback: (next: CmsFeedback | null) => void
  canEdit: boolean
  updatedBy: string | null
  updatedAt: string | null
  updateDraft: (updater: (current: CmsSectionConfigMap[K]) => CmsSectionConfigMap[K]) => void
  resetDraft: () => void
  reload: () => Promise<void>
  handleSave: () => Promise<void>
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

/** Uniform load/edit/save state for one CMS section (dirty tracking + RBAC read-only guard). */
export function useCmsSection<K extends CmsSectionKey>(key: K): UseCmsSectionResult<K> {
  const { can } = useAdminAccess()
  const canEdit = can("action.manage_storefront_cms")
  const [saved, setSaved] = useState<CmsSectionConfigMap[K] | null>(null)
  const [draft, setDraft] = useState<CmsSectionConfigMap[K] | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<CmsFeedback | null>(null)
  const [issues, setIssues] = useState<CmsIssue[]>([])
  const [meta, setMeta] = useState<{ updatedBy: string | null; updatedAt: string | null }>({
    updatedBy: null,
    updatedAt: null,
  })

  const reload = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    setIssues([])
    try {
      const record = await fetchCmsSection(key)
      setSaved(clone(record.payload))
      setDraft(clone(record.payload))
      setMeta({ updatedBy: record.updatedBy, updatedAt: record.updatedAt })
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat konten.")
    } finally {
      setLoading(false)
    }
  }, [key])

  useEffect(() => {
    void reload()
  }, [reload])

  const isDirty = useMemo(
    () => draft !== null && saved !== null && JSON.stringify(draft) !== JSON.stringify(saved),
    [draft, saved]
  )

  const updateDraft = useCallback(
    (updater: (current: CmsSectionConfigMap[K]) => CmsSectionConfigMap[K]) => {
      setDraft((current) => (current ? updater(clone(current)) : current))
    },
    []
  )

  const resetDraft = useCallback(() => {
    if (saved) setDraft(clone(saved))
    setFeedback(null)
    setIssues([])
  }, [saved])

  const handleSave = useCallback(async () => {
    if (!draft || !canEdit) return
    setSaving(true)
    setFeedback(null)
    try {
      const record = await saveCmsSection(key, draft)
      setSaved(clone(record.payload))
      setDraft(clone(record.payload))
      setMeta({ updatedBy: record.updatedBy, updatedAt: record.updatedAt })
      setIssues([])
      setFeedback({ type: "success", text: "Perubahan tersimpan dan langsung tampil di Storefront." })
    } catch (err) {
      const text = err instanceof CmsApiError || err instanceof Error ? err.message : "Gagal menyimpan perubahan."
      setIssues(err instanceof CmsApiError ? err.issues : [])
      setFeedback({ type: "error", text })
    } finally {
      setSaving(false)
    }
  }, [draft, canEdit, key])

  return {
    draft,
    isDirty,
    loading,
    saving,
    loadError,
    feedback,
    issues,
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

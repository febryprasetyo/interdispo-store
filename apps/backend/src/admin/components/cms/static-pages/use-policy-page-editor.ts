import { useCallback, useEffect, useMemo, useState } from "react"
import type { StaticPageUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../../lib/admin-access"
import {
  createAdminStaticPage,
  listAdminStaticPages,
  updateAdminStaticPage,
  type CmsFeedback,
} from "../shared"
import { POLICY_PAGE_PRESETS, type PolicyPageSlug } from "./policy-page-presets"
import {
  cleanStaticPagePayload,
  staticPageToPayload,
  validateStaticPageDraft,
} from "./static-page-form-utils"

function clonePayload(p: StaticPageUpsertPayload): StaticPageUpsertPayload {
  return JSON.parse(JSON.stringify(p)) as StaticPageUpsertPayload
}

export function usePolicyPageEditor(slug: PolicyPageSlug) {
  const preset = POLICY_PAGE_PRESETS[slug]
  const { can } = useAdminAccess()
  const canEdit = can("action.manage_storefront_cms")

  const [pageId, setPageId] = useState<string | null>(null)
  const [form, setForm] = useState<StaticPageUpsertPayload>(() => clonePayload(preset.defaultPayload))
  const [saved, setSaved] = useState<string>(() => JSON.stringify(preset.defaultPayload))
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<CmsFeedback | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const { items } = await listAdminStaticPages({ q: slug })
      const matched = items.find((item) => item.slug === slug)
      if (matched) {
        const payload = staticPageToPayload(matched)
        setPageId(matched.id)
        setForm(payload)
        setSaved(JSON.stringify(payload))
      } else {
        const fallback = clonePayload(preset.defaultPayload)
        setPageId(null)
        setForm(fallback)
        setSaved("")
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat halaman kebijakan.")
    } finally {
      setLoading(false)
    }
  }, [preset.defaultPayload, slug])

  useEffect(() => {
    void load()
  }, [load])

  const isDirty = useMemo(() => JSON.stringify(form) !== saved, [form, saved])

  const set = useCallback(
    (patch: Partial<StaticPageUpsertPayload>) => setForm((cur) => ({ ...cur, ...patch })),
    []
  )

  const applyPreset = useCallback(() => {
    setForm(clonePayload(preset.defaultPayload))
    setFeedback({
      type: "info",
      text: "Template standar telah dimuat ke editor. Sesuaikan isinya lalu klik Simpan Perubahan.",
    })
  }, [preset.defaultPayload])

  const save = useCallback(
    async (statusOverride?: "draft" | "published") => {
      if (!canEdit) return
      const payload = cleanStaticPagePayload({
        ...form,
        slug,
        ...(statusOverride ? { status: statusOverride } : {}),
      })
      const problem = validateStaticPageDraft(payload)
      if (problem) {
        setFeedback({ type: "error", text: problem })
        return
      }
      setSaving(true)
      setFeedback(null)
      try {
        const { item } = pageId
          ? await updateAdminStaticPage(pageId, payload)
          : await createAdminStaticPage(payload)
        const next = staticPageToPayload(item)
        setPageId(item.id)
        setForm(next)
        setSaved(JSON.stringify(next))
        setFeedback({
          type: "success",
          text:
            item.status === "published"
              ? `Halaman ${preset.menuLabel} terbit dan aktif di /info/${slug}.`
              : `Draf halaman ${preset.menuLabel} tersimpan.`,
        })
      } catch (err) {
        setFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Gagal menyimpan halaman.",
        })
      } finally {
        setSaving(false)
      }
    },
    [canEdit, form, pageId, preset.menuLabel, slug]
  )

  return {
    preset,
    pageId,
    canEdit,
    form,
    set,
    applyPreset,
    isDirty,
    loading,
    loadError,
    saving,
    feedback,
    setFeedback,
    save,
    reload: load,
  }
}

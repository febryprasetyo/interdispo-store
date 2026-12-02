import { useCallback, useEffect, useMemo, useState } from "react"
import type { CmsArticleUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../../lib/admin-access"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { createAdminArticle, getAdminArticle, updateAdminArticle, type CmsFeedback } from "../shared"
import { articleToPayload, cleanArticlePayload, emptyArticle, estimateReadMinutes, slugify, validateArticleDraft } from "./article-form-utils"

/** Load/edit/save state for the full-page article editor (`id` undefined = new article). */
export function useArticleEditor(id: string | undefined) {
  const { can } = useAdminAccess()
  const canEdit = can("action.manage_storefront_cms")
  const [form, setForm] = useState<CmsArticleUpsertPayload>(emptyArticle())
  const [saved, setSaved] = useState<string>(JSON.stringify(emptyArticle()))
  const [slugTouched, setSlugTouched] = useState(Boolean(id))
  const [loading, setLoading] = useState(Boolean(id))
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<CmsFeedback | null>(null)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    getAdminArticle(id)
      .then(({ item }) => {
        if (cancelled) return
        const payload = articleToPayload(item)
        setForm(payload)
        setSaved(JSON.stringify(payload))
        setSlugTouched(true)
      })
      .catch((err: Error) => !cancelled && setLoadError(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [id])

  const isDirty = useMemo(() => JSON.stringify(form) !== saved, [form, saved])

  const set = useCallback((patch: Partial<CmsArticleUpsertPayload>) => setForm((cur) => ({ ...cur, ...patch })), [])

  const setTitle = useCallback(
    (title: string) => setForm((cur) => ({ ...cur, title, ...(slugTouched ? {} : { slug: slugify(title) }) })),
    [slugTouched]
  )

  const setSlug = useCallback((slug: string) => {
    setSlugTouched(true)
    setForm((cur) => ({ ...cur, slug: slugify(slug) }))
  }, [])

  const setContent = useCallback(
    (html: string, plainText: string) => setForm((cur) => ({ ...cur, contentHtml: html, readTimeMinutes: estimateReadMinutes(plainText) })),
    []
  )

  const save = useCallback(
    async (statusOverride?: "draft" | "published") => {
      if (!canEdit) return
      const payload = cleanArticlePayload({ ...form, ...(statusOverride ? { status: statusOverride } : {}) })
      const problem = validateArticleDraft(payload)
      if (problem) {
        setFeedback({ type: "error", text: problem })
        return
      }
      setSaving(true)
      setFeedback(null)
      try {
        const { item } = id ? await updateAdminArticle(id, payload) : await createAdminArticle(payload)
        const next = articleToPayload(item)
        setForm(next)
        setSaved(JSON.stringify(next))
        setFeedback({ type: "success", text: item.status === "published" ? "Artikel terbit dan tampil di storefront." : "Draf artikel tersimpan." })
        if (!id) navigateAdmin(`/app/cms/health-articles/${item.id}`)
      } catch (err) {
        setFeedback({ type: "error", text: err instanceof Error ? err.message : "Gagal menyimpan artikel." })
      } finally {
        setSaving(false)
      }
    },
    [canEdit, form, id]
  )

  return { canEdit, form, set, setTitle, setSlug, setContent, isDirty, loading, loadError, saving, feedback, setFeedback, save }
}

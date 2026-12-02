import { useCallback, useEffect, useMemo, useState } from "react"
import type { StaticPageUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../../lib/admin-access"
import { navigateAdmin } from "../../../lib/admin-navigation"
import {
  createAdminStaticPage,
  getAdminStaticPage,
  updateAdminStaticPage,
  type CmsFeedback,
} from "../shared"
import {
  cleanStaticPagePayload,
  emptyStaticPage,
  slugifyStaticPage,
  staticPageToPayload,
  validateStaticPageDraft,
} from "./static-page-form-utils"

export function useStaticPageEditor(id: string | undefined) {
  const { can } = useAdminAccess()
  const canEdit = can("action.manage_storefront_cms")
  const [form, setForm] = useState<StaticPageUpsertPayload>(emptyStaticPage())
  const [saved, setSaved] = useState<string>(JSON.stringify(emptyStaticPage()))
  const [slugTouched, setSlugTouched] = useState(Boolean(id))
  const [loading, setLoading] = useState(Boolean(id))
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<CmsFeedback | null>(null)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    getAdminStaticPage(id)
      .then(({ item }) => {
        if (cancelled) return
        const payload = staticPageToPayload(item)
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

  const set = useCallback((patch: Partial<StaticPageUpsertPayload>) => setForm((cur) => ({ ...cur, ...patch })), [])

  const setTitle = useCallback(
    (title: string) => setForm((cur) => ({ ...cur, title, ...(slugTouched ? {} : { slug: slugifyStaticPage(title) }) })),
    [slugTouched]
  )

  const setSlug = useCallback((slug: string) => {
    setSlugTouched(true)
    setForm((cur) => ({ ...cur, slug: slugifyStaticPage(slug) }))
  }, [])

  const setContent = useCallback((html: string) => setForm((cur) => ({ ...cur, contentHtml: html })), [])

  const save = useCallback(
    async (statusOverride?: "draft" | "published") => {
      if (!canEdit) return
      const payload = cleanStaticPagePayload({ ...form, ...(statusOverride ? { status: statusOverride } : {}) })
      const problem = validateStaticPageDraft(payload)
      if (problem) {
        setFeedback({ type: "error", text: problem })
        return
      }
      setSaving(true)
      setFeedback(null)
      try {
        const { item } = id ? await updateAdminStaticPage(id, payload) : await createAdminStaticPage(payload)
        const next = staticPageToPayload(item)
        setForm(next)
        setSaved(JSON.stringify(next))
        setFeedback({
          type: "success",
          text: item.status === "published" ? "Halaman statis terbit dan aktif di storefront." : "Draf halaman statis tersimpan.",
        })
        if (!id) navigateAdmin(`/app/cms/static-pages/${item.id}`)
      } catch (err) {
        setFeedback({ type: "error", text: err instanceof Error ? err.message : "Gagal menyimpan halaman statis." })
      } finally {
        setSaving(false)
      }
    },
    [canEdit, form, id]
  )

  return { canEdit, form, set, setTitle, setSlug, setContent, isDirty, loading, loadError, saving, feedback, setFeedback, save }
}

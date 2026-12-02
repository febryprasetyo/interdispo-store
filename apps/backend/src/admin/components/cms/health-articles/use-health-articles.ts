import { useCallback, useEffect, useMemo, useState } from "react"
import type { CmsArticleRecord, CmsArticleUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../../lib/admin-access"
import {
  deleteAdminArticle,
  listAdminArticles,
  updateAdminArticle,
  type CmsFeedback,
} from "../shared"

export type ArticleStatusFilter = "all" | "published" | "draft"

export function useHealthArticles() {
  const { can } = useAdminAccess()
  const canEdit = can("action.manage_storefront_cms")
  const [items, setItems] = useState<CmsArticleRecord[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<CmsFeedback | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<ArticleStatusFilter>("all")
  const [tagFilter, setTagFilter] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<CmsArticleRecord | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const res = await listAdminArticles()
      setItems(res.items)
      setTags(res.tags)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat artikel.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter(
      (a) =>
        (statusFilter === "all" || a.status === statusFilter) &&
        (!tagFilter || a.tag === tagFilter) &&
        (!q || `${a.title} ${a.excerpt} ${a.slug}`.toLowerCase().includes(q))
    )
  }, [items, search, statusFilter, tagFilter])

  const stats = useMemo(
    () => ({
      total: items.length,
      published: items.filter((a) => a.status === "published").length,
      draft: items.filter((a) => a.status === "draft").length,
      featured: items.filter((a) => a.status === "published" && a.isFeatured).length,
    }),
    [items]
  )

  const run = useCallback(
    async (action: () => Promise<void>, success: string) => {
      setBusy(true)
      setFeedback(null)
      try {
        await action()
        setFeedback({ type: "success", text: success })
        await load()
        return true
      } catch (err) {
        setFeedback({ type: "error", text: err instanceof Error ? err.message : "Gagal memproses permintaan." })
        return false
      } finally {
        setBusy(false)
      }
    },
    [load]
  )

  const quickPatch = useCallback(
    (article: CmsArticleRecord, patch: Partial<CmsArticleUpsertPayload>, message: string) =>
      run(async () => {
        await updateAdminArticle(article.id, patch)
      }, message),
    [run]
  )

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return
    const ok = await run(async () => {
      await deleteAdminArticle(deleteTarget.id)
    }, "Artikel dihapus.")
    if (ok) setDeleteTarget(null)
  }, [deleteTarget, run])

  return {
    canEdit,
    items,
    filtered,
    tags,
    stats,
    loading,
    loadError,
    feedback,
    setFeedback,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    tagFilter,
    setTagFilter,
    deleteTarget,
    setDeleteTarget,
    busy,
    load,
    quickPatch,
    confirmDelete,
  }
}

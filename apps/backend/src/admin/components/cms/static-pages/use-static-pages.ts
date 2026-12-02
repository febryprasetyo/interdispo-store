import { useCallback, useEffect, useMemo, useState } from "react"
import type { StaticPageRecord, StaticPageUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { useAdminAccess } from "../../../lib/admin-access"
import {
  deleteAdminStaticPage,
  listAdminStaticPages,
  updateAdminStaticPage,
  type CmsFeedback,
} from "../shared"

export type StaticPageStatusFilter = "all" | "published" | "draft"

export function useStaticPages() {
  const { can } = useAdminAccess()
  const canEdit = can("action.manage_storefront_cms")
  const [items, setItems] = useState<StaticPageRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<CmsFeedback | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StaticPageStatusFilter>("all")
  const [deleteTarget, setDeleteTarget] = useState<StaticPageRecord | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const res = await listAdminStaticPages()
      setItems(Array.isArray(res.items) ? res.items : [])
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat halaman statis.")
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
      (p) =>
        (statusFilter === "all" || p.status === statusFilter) &&
        (!q || `${p.title} ${p.slug} ${p.badge ?? ""}`.toLowerCase().includes(q))
    )
  }, [items, search, statusFilter])

  const stats = useMemo(
    () => ({
      total: items.length,
      published: items.filter((p) => p.status === "published").length,
      draft: items.filter((p) => p.status === "draft").length,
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
        setFeedback({ type: "error", text: err instanceof Error ? err.message : "Aksi gagal." })
        return false
      } finally {
        setBusy(false)
      }
    },
    [load]
  )

  const quickPatch = useCallback(
    (page: StaticPageRecord, patch: Partial<StaticPageUpsertPayload>, message: string) =>
      run(async () => {
        await updateAdminStaticPage(page.id, patch)
      }, message),
    [run]
  )

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return
    const ok = await run(async () => {
      await deleteAdminStaticPage(deleteTarget.id)
    }, "Halaman statis dihapus.")
    if (ok) setDeleteTarget(null)
  }, [deleteTarget, run])

  return {
    canEdit,
    items,
    filtered,
    stats,
    loading,
    loadError,
    feedback,
    setFeedback,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    deleteTarget,
    setDeleteTarget,
    busy,
    load,
    quickPatch,
    confirmDelete,
  }
}

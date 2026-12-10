import type { FormEvent } from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import {
  EMPTY_MASTER_AKD_FORM,
  MASTER_AKD_PAGE_SIZE,
  type MasterAkdFormState,
  type MasterAkdJenisFilter,
  type MasterAkdNotice,
  type MasterAkdRecord,
  type MasterAkdStats,
  type MasterAkdStatusFilter,
} from "./types"

/**
 * State management, filtering, pagination, and CRUD actions for the Master Izin Edar (AKD/AKL) page.
 */
export function useMasterAkd() {
  const [items, setItems] = useState<MasterAkdRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<MasterAkdNotice | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [jenisFilter, setJenisFilter] = useState<MasterAkdJenisFilter>("ALL")
  const [statusFilter, setStatusFilter] = useState<MasterAkdStatusFilter>("ALL")
  const [pageIndex, setPageIndex] = useState(0)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MasterAkdRecord | null>(null)
  const [form, setForm] = useState<MasterAkdFormState>(EMPTY_MASTER_AKD_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<MasterAkdRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadItems = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await rbacFetch("/admin/master-akd")
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { message?: string }
        throw new Error(errJson.message || `Gagal memuat data izin edar (${res.status})`)
      }
      const json = (await res.json()) as { items?: MasterAkdRecord[] }
      setItems(Array.isArray(json.items) ? json.items : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal terhubung ke server.")
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadItems()
  }, [loadItems])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])

  const stats: MasterAkdStats = useMemo(() => {
    let akd = 0
    let akl = 0
    let active = 0
    for (const item of items) {
      if (item.jenis === "AKD") akd += 1
      if (item.jenis === "AKL") akl += 1
      if (item.is_active) active += 1
    }
    return {
      total: items.length,
      akd,
      akl,
      active,
    }
  }, [items])

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return items.filter((item) => {
      if (jenisFilter !== "ALL" && item.jenis !== jenisFilter) return false
      if (statusFilter === "ACTIVE" && !item.is_active) return false
      if (statusFilter === "INACTIVE" && item.is_active) return false
      if (!q) return true
      return (
        item.nomor_izin.toLowerCase().includes(q) ||
        item.nama_produk.toLowerCase().includes(q) ||
        item.jenis.toLowerCase().includes(q)
      )
    })
  }, [items, searchQuery, jenisFilter, statusFilter])

  const pageSize = MASTER_AKD_PAGE_SIZE
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize))

  useEffect(() => {
    setPageIndex(0)
  }, [searchQuery, jenisFilter, statusFilter])

  useEffect(() => {
    if (pageIndex >= pageCount) {
      setPageIndex(Math.max(0, pageCount - 1))
    }
  }, [pageIndex, pageCount])

  const paginatedItems = useMemo(() => {
    const start = pageIndex * pageSize
    return filteredItems.slice(start, start + pageSize)
  }, [filteredItems, pageIndex, pageSize])

  const resetFilters = useCallback(() => {
    setSearchQuery("")
    setJenisFilter("ALL")
    setStatusFilter("ALL")
    setPageIndex(0)
  }, [])

  const openCreateModal = useCallback(() => {
    setEditingItem(null)
    setForm(EMPTY_MASTER_AKD_FORM)
    setFormError(null)
    setModalOpen(true)
  }, [])

  const openEditModal = useCallback((item: MasterAkdRecord) => {
    setEditingItem(item)
    setForm({
      nomor_izin: item.nomor_izin,
      jenis: item.jenis,
      nama_produk: item.nama_produk,
      masa_berlaku: item.masa_berlaku || "",
      is_active: item.is_active,
    })
    setFormError(null)
    setModalOpen(true)
  }, [])

  const closeModal = useCallback(() => {
    if (saving) return
    setModalOpen(false)
    setEditingItem(null)
    setFormError(null)
  }, [saving])

  const handleNomorIzinChange = useCallback(
    (val: string) => {
      setForm((prev) => {
        const upper = val.trim().toUpperCase()
        let nextJenis = prev.jenis
        if (!editingItem) {
          if (upper.startsWith("AKL")) nextJenis = "AKL"
          else if (upper.startsWith("AKD")) nextJenis = "AKD"
        }
        return {
          ...prev,
          nomor_izin: val,
          jenis: nextJenis,
        }
      })
    },
    [editingItem]
  )

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault()
      setFormError(null)

      const trimmedNomor = form.nomor_izin.trim()
      const trimmedNama = form.nama_produk.trim()

      if (!trimmedNomor) {
        setFormError("Nomor izin edar wajib diisi.")
        return
      }
      if (!trimmedNama) {
        setFormError("Nama produk sesuai izin wajib diisi.")
        return
      }

      setSaving(true)
      try {
        const payload = {
          nomor_izin: trimmedNomor,
          jenis: form.jenis,
          nama_produk: trimmedNama,
          masa_berlaku: form.masa_berlaku.trim() ? form.masa_berlaku.trim() : null,
          is_active: form.is_active,
        }

        const url = editingItem
          ? `/admin/master-akd/${encodeURIComponent(editingItem.id)}`
          : "/admin/master-akd"
        const method = editingItem ? "PUT" : "POST"

        const res = await rbacFetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })

        const json = (await res.json().catch(() => ({}))) as {
          item?: MasterAkdRecord
          message?: string
        }

        if (!res.ok) {
          throw new Error(json.message || `Gagal menyimpan data (${res.status})`)
        }

        setModalOpen(false)
        setEditingItem(null)
        setNotice({
          type: "success",
          text: editingItem
            ? `Nomor izin ${trimmedNomor} berhasil diperbarui.`
            : `Nomor izin ${trimmedNomor} berhasil ditambahkan ke Master Izin Edar.`,
        })
        await loadItems()
      } catch (err) {
        setFormError(
          err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan."
        )
      } finally {
        setSaving(false)
      }
    },
    [editingItem, form, loadItems]
  )

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await rbacFetch(
        `/admin/master-akd/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: "DELETE",
        }
      )
      const json = (await res.json().catch(() => ({}))) as { message?: string }
      if (!res.ok) {
        throw new Error(json.message || `Gagal menghapus data (${res.status})`)
      }
      const deletedNomor = deleteTarget.nomor_izin
      setDeleteTarget(null)
      setNotice({
        type: "success",
        text: `Nomor izin ${deletedNomor} telah dihapus.`,
      })
      await loadItems()
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof Error ? err.message : "Gagal menghapus nomor izin edar.",
      })
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }, [deleteTarget, loadItems])

  return {
    items,
    filteredItems,
    paginatedItems,
    stats,
    loading,
    error,
    notice,
    setNotice,
    searchQuery,
    setSearchQuery,
    jenisFilter,
    setJenisFilter,
    statusFilter,
    setStatusFilter,
    pageIndex,
    setPageIndex,
    pageSize,
    pageCount,
    resetFilters,
    modalOpen,
    editingItem,
    form,
    setForm,
    formError,
    saving,
    deleteTarget,
    setDeleteTarget,
    deleting,
    loadItems,
    openCreateModal,
    openEditModal,
    closeModal,
    handleNomorIzinChange,
    handleSubmit,
    handleConfirmDelete,
  }
}

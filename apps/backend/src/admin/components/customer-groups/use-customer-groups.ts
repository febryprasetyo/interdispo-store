import { toast } from "@medusajs/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  createCustomerGroupApi,
  deleteCustomerGroupApi,
  getCustomerGroupApi,
  listCustomerGroupsApi,
  manageCustomerGroupMembersApi,
  updateCustomerGroupApi,
} from "./customer-group-api"
import {
  getGroupMemberCount,
  type CustomerGroupKpiSummary,
  type CustomerGroupMutationInput,
  type CustomerGroupRecord,
} from "./types"

export function useCustomerGroups(limit = 20) {
  const [groups, setGroups] = useState<CustomerGroupRecord[]>([])
  const [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
      setOffset(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await listCustomerGroupsApi({
        q: debouncedQuery || undefined,
        limit,
        offset,
      })
      setGroups(data.customer_groups)
      setTotal(data.count)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar grup pelanggan.")
    } finally {
      setLoading(false)
    }
  }, [debouncedQuery, limit, offset])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const kpi = useMemo<CustomerGroupKpiSummary>(() => {
    let totalMembers = 0
    let activeGroups = 0
    let emptyGroups = 0
    for (const group of groups) {
      const count = getGroupMemberCount(group)
      totalMembers += count
      if (count > 0) activeGroups += 1
      else emptyGroups += 1
    }
    return {
      totalGroups: total,
      totalMembers,
      activeGroups,
      emptyGroups,
    }
  }, [groups, total])

  const createGroup = async (input: CustomerGroupMutationInput) => {
    setSaving(true)
    try {
      const created = await createCustomerGroupApi(input)
      toast.success(`Grup "${created.name}" berhasil dibuat.`)
      await refresh()
      return created
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat grup pelanggan.")
      return null
    } finally {
      setSaving(false)
    }
  }

  const updateGroup = async (id: string, input: CustomerGroupMutationInput) => {
    setSaving(true)
    try {
      const updated = await updateCustomerGroupApi(id, input)
      toast.success(`Grup "${updated.name}" berhasil diperbarui.`)
      await refresh()
      return updated
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memperbarui grup pelanggan.")
      return null
    } finally {
      setSaving(false)
    }
  }

  const deleteGroup = async (group: CustomerGroupRecord) => {
    setSaving(true)
    try {
      await deleteCustomerGroupApi(group.id)
      toast.success(`Grup "${group.name}" berhasil dihapus.`)
      await refresh()
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus grup pelanggan.")
      return false
    } finally {
      setSaving(false)
    }
  }

  return {
    groups,
    total,
    offset,
    limit,
    searchQuery,
    loading,
    saving,
    error,
    kpi,
    setOffset,
    setSearchQuery,
    clearError: () => setError(null),
    refresh,
    createGroup,
    updateGroup,
    deleteGroup,
  }
}

export function useCustomerGroupDetail(groupId: string) {
  const [group, setGroup] = useState<CustomerGroupRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!groupId) return
    setLoading(true)
    setError(null)
    try {
      const data = await getCustomerGroupApi(groupId)
      setGroup(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat detail grup pelanggan.")
    } finally {
      setLoading(false)
    }
  }, [groupId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const updateGroup = async (input: CustomerGroupMutationInput) => {
    if (!group) return null
    setSaving(true)
    try {
      await updateCustomerGroupApi(group.id, input)
      const latest = await getCustomerGroupApi(group.id)
      setGroup(latest)
      toast.success(`Informasi grup "${latest.name}" berhasil disimpan.`)
      return latest
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan informasi grup.")
      return null
    } finally {
      setSaving(false)
    }
  }

  const addMembers = async (customerIds: string[]) => {
    if (!group || customerIds.length === 0) return false
    setSaving(true)
    try {
      await manageCustomerGroupMembersApi(group.id, { add: customerIds })
      const latest = await getCustomerGroupApi(group.id)
      setGroup(latest)
      toast.success(`${customerIds.length} pelanggan ditambahkan ke grup.`)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menambahkan anggota ke grup.")
      return false
    } finally {
      setSaving(false)
    }
  }

  const removeMember = async (customerId: string, displayName: string) => {
    if (!group) return false
    setSaving(true)
    try {
      await manageCustomerGroupMembersApi(group.id, { remove: [customerId] })
      const latest = await getCustomerGroupApi(group.id)
      setGroup(latest)
      toast.success(`${displayName} dikeluarkan dari grup.`)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengeluarkan anggota dari grup.")
      return false
    } finally {
      setSaving(false)
    }
  }

  const deleteGroup = async () => {
    if (!group) return false
    setSaving(true)
    try {
      await deleteCustomerGroupApi(group.id)
      toast.success(`Grup "${group.name}" berhasil dihapus.`)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus grup pelanggan.")
      return false
    } finally {
      setSaving(false)
    }
  }

  return {
    group,
    loading,
    saving,
    error,
    clearError: () => setError(null),
    refresh,
    updateGroup,
    addMembers,
    removeMember,
    deleteGroup,
  }
}

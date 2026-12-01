import { useCallback, useEffect, useMemo, useState } from "react"
import { rbacFetch, useAdminAccess } from "../../lib/admin-access"
import {
  ACTION_PARENTS,
  type InterdispoRole,
  type PermissionKey,
  type RbacAuditLogRecord,
  type RbacUserRecord,
  type SensitiveActionKey,
  type TeamAccessPresetMap,
} from "./types"

export function useTeamAccess() {
  const { me: currentAdmin, refreshAccess } = useAdminAccess()

  const [users, setUsers] = useState<RbacUserRecord[]>([])
  const [superAdminCount, setSuperAdminCount] = useState(0)
  const [presets, setPresets] = useState<TeamAccessPresetMap | null>(null)
  const [auditLogs, setAuditLogs] = useState<RbacAuditLogRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [logsLoading, setLogsLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info"
    text: string
  } | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState<"all" | InterdispoRole>("all")
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)

  const [draftRole, setDraftRole] = useState<InterdispoRole>("admin_cs")
  const [draftOverrides, setDraftOverrides] = useState<
    Partial<Record<PermissionKey, boolean>>
  >({})
  const [reason, setReason] = useState("")

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await rbacFetch("/admin/rbac/users")
      if (!res.ok) {
        throw new Error(`Gagal memuat data staf (${res.status})`)
      }
      const data = (await res.json()) as {
        users: RbacUserRecord[]
        super_admin_count: number
        presets: TeamAccessPresetMap
      }
      setUsers(data.users)
      setSuperAdminCount(data.super_admin_count)
      setPresets(data.presets)
      setSelectedUserId((prev) =>
        prev && data.users.some((u) => u.id === prev)
          ? prev
          : data.users[0]?.id ?? null
      )
    } catch (error) {
      setFeedback({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal memuat daftar staf admin.",
      })
    } finally {
      setLoading(false)
    }
  }, [])

  const loadAuditLogs = useCallback(async () => {
    setLogsLoading(true)
    try {
      const res = await rbacFetch("/admin/rbac/audit-logs?limit=50")
      if (!res.ok) {
        throw new Error(`Gagal memuat audit log (${res.status})`)
      }
      const data = (await res.json()) as { logs: RbacAuditLogRecord[] }
      setAuditLogs(data.logs)
    } catch (error) {
      setFeedback({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal memuat riwayat audit hak akses.",
      })
    } finally {
      setLogsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) ?? null,
    [users, selectedUserId]
  )

  useEffect(() => {
    if (!selectedUser) return
    setDraftRole(selectedUser.access.role)
    setDraftOverrides({ ...selectedUser.access.overrides })
    setReason("")
  }, [selectedUser])

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return users.filter((u) => {
      if (roleFilter !== "all" && u.access.role !== roleFilter) return false
      if (!q) return true
      const fullName = `${u.first_name ?? ""} ${u.last_name ?? ""}`.toLowerCase()
      return u.email.toLowerCase().includes(q) || fullName.includes(q)
    })
  }, [users, searchQuery, roleFilter])

  const effectiveDraftPermissions = useMemo(() => {
    if (!presets) return null
    const base = { ...presets[draftRole] }
    if (draftRole === "super_admin") {
      return base
    }
    for (const [k, v] of Object.entries(draftOverrides)) {
      if (typeof v === "boolean") {
        base[k as PermissionKey] = v
      }
    }
    for (const [actionKey, parents] of Object.entries(ACTION_PARENTS)) {
      const anyParentOn = parents.some((p) => base[p])
      if (!anyParentOn) {
        base[actionKey as SensitiveActionKey] = false
      }
    }
    return base
  }, [presets, draftRole, draftOverrides])

  const handleTogglePermission = useCallback(
    (key: PermissionKey, nextVal: boolean) => {
      if (!presets || draftRole === "super_admin") return
      const presetVal = presets[draftRole][key]
      setDraftOverrides((prev) => {
        const next = { ...prev }
        if (nextVal === presetVal) {
          delete next[key]
        } else {
          next[key] = nextVal
        }
        return next
      })
    },
    [presets, draftRole]
  )

  const handleResetToDefault = useCallback(() => {
    setDraftOverrides({})
  }, [])

  const handleSave = useCallback(async () => {
    if (!selectedUser) return
    if (reason.trim().length < 5) {
      setFeedback({
        type: "error",
        text: "Alasan perubahan wajib diisi minimal 5 karakter untuk audit log.",
      })
      return
    }

    setSaving(true)
    setFeedback(null)
    try {
      const res = await rbacFetch(`/admin/rbac/users/${selectedUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: draftRole,
          overrides: draftRole === "super_admin" ? {} : draftOverrides,
          reason: reason.trim(),
        }),
      })

      const body = (await res.json()) as {
        message?: string
        user?: RbacUserRecord
      }
      if (!res.ok) {
        throw new Error(body.message || "Gagal menyimpan perubahan hak akses.")
      }

      await loadUsers()
      if (selectedUser.id === currentAdmin?.user_id) {
        await refreshAccess()
      }
      setReason("")
      setFeedback({
        type: "success",
        text: `Hak akses untuk ${selectedUser.email} berhasil disimpan dan dicatat ke audit log.`,
      })
    } catch (error) {
      setFeedback({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat menyimpan hak akses.",
      })
    } finally {
      setSaving(false)
    }
  }, [
    selectedUser,
    reason,
    draftRole,
    draftOverrides,
    loadUsers,
    currentAdmin?.user_id,
    refreshAccess,
  ])

  return {
    currentAdmin,
    users,
    filteredUsers,
    selectedUser,
    selectedUserId,
    setSelectedUserId,
    superAdminCount,
    presets,
    auditLogs,
    loading,
    logsLoading,
    saving,
    feedback,
    setFeedback,
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    draftRole,
    setDraftRole,
    draftOverrides,
    effectiveDraftPermissions,
    reason,
    setReason,
    loadUsers,
    loadAuditLogs,
    handleTogglePermission,
    handleResetToDefault,
    handleSave,
  }
}

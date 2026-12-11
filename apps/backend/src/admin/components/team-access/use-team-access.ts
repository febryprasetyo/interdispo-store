import { useCallback, useEffect, useMemo, useState } from "react"
import { rbacFetch, useAdminAccess } from "../../lib/admin-access"
import type {
  AdminAccountStatus,
  RbacAuditLogRecord,
  RbacRoleRecord,
  RbacUserRecord,
  TeamAccessPresetMap,
} from "./types"

export type TeamFeedback = { type: "success" | "error" | "info"; text: string } | null
export type StatusFilter = "all" | AdminAccountStatus

async function readJson<T>(path: string, fallback: string): Promise<T> {
  const res = await rbacFetch(path)
  const data = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok) throw new Error(data.message || `${fallback} (${res.status})`)
  return data
}

/** Data + filters for "Tim & Hak Akses": staff accounts, roles and the audit log. */
export function useTeamAccess() {
  const { me: currentAdmin, refreshAccess } = useAdminAccess()

  const [users, setUsers] = useState<RbacUserRecord[]>([])
  const [roles, setRoles] = useState<RbacRoleRecord[]>([])
  const [superAdminCount, setSuperAdminCount] = useState(0)
  const [presets, setPresets] = useState<TeamAccessPresetMap | null>(null)
  const [auditLogs, setAuditLogs] = useState<RbacAuditLogRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [rolesLoading, setRolesLoading] = useState(true)
  const [logsLoading, setLogsLoading] = useState(false)
  const [feedback, setFeedback] = useState<TeamFeedback>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const reportError = useCallback((error: unknown, fallback: string) => {
    setFeedback({ type: "error", text: error instanceof Error ? error.message : fallback })
  }, [])

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const data = await readJson<{
        users: RbacUserRecord[]
        super_admin_count: number
        presets: TeamAccessPresetMap
      }>("/admin/rbac/users", "Gagal memuat data staf")
      setUsers(data.users)
      setSuperAdminCount(data.super_admin_count)
      setPresets(data.presets)
    } catch (error) {
      reportError(error, "Gagal memuat daftar staf admin.")
    } finally {
      setLoading(false)
    }
  }, [reportError])

  const loadRoles = useCallback(async () => {
    setRolesLoading(true)
    try {
      const data = await readJson<{ roles: RbacRoleRecord[] }>("/admin/rbac/role-presets", "Gagal memuat role")
      setRoles(data.roles)
    } catch (error) {
      reportError(error, "Gagal memuat daftar role.")
    } finally {
      setRolesLoading(false)
    }
  }, [reportError])

  const loadAuditLogs = useCallback(async () => {
    setLogsLoading(true)
    try {
      const data = await readJson<{ logs: RbacAuditLogRecord[] }>(
        "/admin/rbac/audit-logs?limit=50",
        "Gagal memuat audit log"
      )
      setAuditLogs(data.logs)
    } catch (error) {
      reportError(error, "Gagal memuat riwayat audit hak akses.")
    } finally {
      setLogsLoading(false)
    }
  }, [reportError])

  /** Reloads users and roles; refreshes the signed-in admin's own access when it may have changed. */
  const reloadAll = useCallback(async () => {
    await Promise.all([loadUsers(), loadRoles()])
    await refreshAccess()
  }, [loadUsers, loadRoles, refreshAccess])

  useEffect(() => {
    void loadUsers()
    void loadRoles()
  }, [loadUsers, loadRoles])

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return users.filter((u) => {
      if (roleFilter !== "all" && u.access.role !== roleFilter) return false
      if (statusFilter !== "all" && u.account.status !== statusFilter) return false
      if (!q) return true
      const fullName = `${u.first_name ?? ""} ${u.last_name ?? ""}`.toLowerCase()
      return u.email.toLowerCase().includes(q) || fullName.includes(q)
    })
  }, [users, searchQuery, roleFilter, statusFilter])

  return {
    currentAdmin,
    isSuperAdmin: Boolean(currentAdmin?.access.isSuperAdmin),
    users,
    filteredUsers,
    roles,
    superAdminCount,
    presets,
    auditLogs,
    loading,
    rolesLoading,
    logsLoading,
    feedback,
    setFeedback,
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    loadUsers,
    loadRoles,
    loadAuditLogs,
    reloadAll,
  }
}

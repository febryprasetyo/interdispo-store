import { useCallback, useEffect, useMemo, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import {
  applyActionParents,
  buildPermissionMap,
  type PermissionKey,
  type RbacRoleRecord,
} from "./types"
import type { TeamFeedback } from "./use-team-access"

/** Sentinel selection key for a role that is being created. */
export const NEW_ROLE_KEY = "__new__"

export interface RoleDraft {
  name: string
  description: string
  permissions: Record<PermissionKey, boolean>
  reason: string
}

function draftFrom(role: RbacRoleRecord | null): RoleDraft {
  return {
    name: role?.name ?? "",
    description: role?.description ?? "",
    permissions: role ? { ...role.permissions } : { ...buildPermissionMap(false), "module.dashboard": true },
    reason: "",
  }
}

async function sendJson<T>(url: string, method: string, body: unknown, fallback: string): Promise<T> {
  const res = await rbacFetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  })
  const data = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok) throw new Error(data.message || fallback)
  return data
}

/** Selection, draft and save/create/delete for the "Role & Hak Akses" tab. */
export function useRoleEditor(params: {
  roles: RbacRoleRecord[]
  onChanged: () => Promise<void>
  setFeedback: (feedback: TeamFeedback) => void
}) {
  const { roles, onChanged, setFeedback } = params
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [draft, setDraft] = useState<RoleDraft>(draftFrom(null))
  const [saving, setSaving] = useState(false)

  const selectedRole = useMemo(
    () => (selectedKey === NEW_ROLE_KEY ? null : roles.find((r) => r.key === selectedKey) ?? null),
    [roles, selectedKey]
  )
  const isNew = selectedKey === NEW_ROLE_KEY

  useEffect(() => {
    if (!selectedKey && roles.length > 0) setSelectedKey(roles[0].key)
    if (selectedKey && selectedKey !== NEW_ROLE_KEY && roles.length > 0 && !roles.some((r) => r.key === selectedKey)) {
      setSelectedKey(roles[0].key)
    }
  }, [roles, selectedKey])

  useEffect(() => {
    if (isNew) return
    setDraft(draftFrom(selectedRole))
  }, [selectedRole, isNew])

  const startNew = useCallback(() => {
    setSelectedKey(NEW_ROLE_KEY)
    setDraft(draftFrom(null))
  }, [])

  const togglePermission = useCallback((key: PermissionKey, next: boolean) => {
    setDraft((prev) => ({ ...prev, permissions: applyActionParents({ ...prev.permissions, [key]: next }) }))
  }, [])

  const dirty = useMemo(() => {
    if (isNew) return true
    if (!selectedRole) return false
    const base = draftFrom(selectedRole)
    return (
      base.name !== draft.name ||
      base.description !== draft.description ||
      Object.keys(base.permissions).some((k) => base.permissions[k as PermissionKey] !== draft.permissions[k as PermissionKey])
    )
  }, [draft, selectedRole, isNew])

  const save = useCallback(async () => {
    setSaving(true)
    setFeedback(null)
    try {
      const payload = {
        name: draft.name,
        description: draft.description,
        permissions: draft.permissions,
        reason: draft.reason,
      }
      const data = isNew
        ? await sendJson<{ role: RbacRoleRecord }>("/admin/rbac/role-presets", "POST", payload, "Gagal membuat role.")
        : await sendJson<{ role: RbacRoleRecord }>(
            `/admin/rbac/role-presets/${selectedKey}`,
            "POST",
            payload,
            "Gagal menyimpan role."
          )
      await onChanged()
      setSelectedKey(data.role.key)
      setFeedback({
        type: "success",
        text: isNew
          ? `Role ${data.role.name} dibuat. Tetapkan ke akun staf melalui Edit di Daftar Pengguna.`
          : `Hak akses role ${data.role.name} tersimpan dan berlaku untuk ${data.role.user_count} akun.`,
      })
    } catch (error) {
      setFeedback({ type: "error", text: error instanceof Error ? error.message : "Gagal menyimpan role." })
    } finally {
      setSaving(false)
    }
  }, [draft, isNew, selectedKey, onChanged, setFeedback])

  const remove = useCallback(
    async (reason: string): Promise<boolean> => {
      if (!selectedRole) return false
      setSaving(true)
      setFeedback(null)
      try {
        await sendJson(`/admin/rbac/role-presets/${selectedRole.key}`, "DELETE", { reason }, "Gagal menghapus role.")
        setSelectedKey(null)
        await onChanged()
        setFeedback({ type: "success", text: `Role ${selectedRole.name} dihapus.` })
        return true
      } catch (error) {
        setFeedback({ type: "error", text: error instanceof Error ? error.message : "Gagal menghapus role." })
        return false
      } finally {
        setSaving(false)
      }
    },
    [selectedRole, onChanged, setFeedback]
  )

  return {
    selectedKey,
    setSelectedKey,
    selectedRole,
    isNew,
    draft,
    setDraft,
    dirty,
    saving,
    startNew,
    togglePermission,
    save,
    remove,
  }
}

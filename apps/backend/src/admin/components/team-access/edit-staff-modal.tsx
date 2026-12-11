import { Button } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { formatDateId } from "../../lib/format"
import { AdminModal, AdminStatusBadge } from "../ui"
import { FormField } from "./form-field"
import { PermissionMatrix } from "./permission-matrix"
import {
  ACCOUNT_STATUS_META,
  applyActionParents,
  buildPermissionMap,
  SUPER_ADMIN_ROLE,
  type InterdispoRole,
  type PermissionKey,
  type RbacRoleRecord,
  type RbacUserRecord,
} from "./types"
import type { UpdateStaffInput } from "./use-staff-accounts"

export interface EditStaffModalProps {
  user: RbacUserRecord | null
  roles: RbacRoleRecord[]
  currentUserId?: string
  actorIsSuperAdmin: boolean
  superAdminCount: number
  busy: boolean
  onClose: () => void
  onSubmit: (user: RbacUserRecord, input: UpdateStaffInput) => Promise<boolean>
}

const SELECT_STYLE = {
  backgroundColor: "var(--id-surface-subtle)",
  borderColor: "var(--id-border)",
  color: "var(--id-text)",
}

function sameOverrides(a: Partial<Record<PermissionKey, boolean>>, b: Partial<Record<PermissionKey, boolean>>) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<PermissionKey>
  for (const key of keys) if (a[key] !== b[key]) return false
  return true
}

/** Edit dialog for one staff account: name, role and optional per-user permission exceptions. */
export function EditStaffModal({
  user,
  roles,
  currentUserId,
  actorIsSuperAdmin,
  superAdminCount,
  busy,
  onClose,
  onSubmit,
}: EditStaffModalProps) {
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [role, setRole] = useState<InterdispoRole>("admin_cs")
  const [overrides, setOverrides] = useState<Partial<Record<PermissionKey, boolean>>>({})
  const [reason, setReason] = useState("")

  useEffect(() => {
    if (!user) return
    setFirstName(user.first_name ?? "")
    setLastName(user.last_name ?? "")
    setRole(user.access.role)
    setOverrides({ ...user.access.overrides })
    setReason("")
  }, [user])

  const preset = useMemo(() => {
    if (role === SUPER_ADMIN_ROLE) return buildPermissionMap(true)
    return roles.find((r) => r.key === role)?.permissions ?? buildPermissionMap(false)
  }, [roles, role])

  const effective = useMemo(() => {
    if (role === SUPER_ADMIN_ROLE) return preset
    const merged = { ...preset }
    for (const [key, value] of Object.entries(overrides)) {
      if (typeof value === "boolean") merged[key as PermissionKey] = value
    }
    return applyActionParents(merged)
  }, [preset, overrides, role])

  if (!user) return null

  const isSelf = user.id === currentUserId
  const isLastSuperAdmin = user.access.isSuperAdmin && superAdminCount <= 1
  const readOnlyAccess = !actorIsSuperAdmin && (user.access.isSuperAdmin || role === SUPER_ADMIN_ROLE)
  const accessChanged = role !== user.access.role || !sameOverrides(overrides, user.access.overrides)
  const overrideCount = role === SUPER_ADMIN_ROLE ? 0 : Object.keys(overrides).length
  const statusMeta = ACCOUNT_STATUS_META[user.account.status]

  const changeRole = (next: InterdispoRole) => {
    setRole(next)
    setOverrides({})
  }

  const toggle = (key: PermissionKey, next: boolean) => {
    setOverrides((prev) => {
      const draft = { ...prev }
      if (next === preset[key]) delete draft[key]
      else draft[key] = next
      return draft
    })
  }

  const submit = async () => {
    const ok = await onSubmit(user, {
      first_name: firstName,
      last_name: lastName,
      role,
      overrides: role === SUPER_ADMIN_ROLE ? {} : overrides,
      reason,
      accessChanged,
    })
    if (ok) onClose()
  }

  return (
    <AdminModal
      open
      onClose={onClose}
      closeDisabled={busy}
      title="Edit Akun Staf"
      subtitle={user.email}
      size="2xl"
      footer={
        <>
          <Button variant="secondary" size="small" disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button
            size="small"
            isLoading={busy}
            disabled={readOnlyAccess || (accessChanged && reason.trim().length < 5)}
            onClick={() => void submit()}
          >
            Simpan Perubahan
          </Button>
        </>
      }
    >
      <div className="space-y-5 max-h-[65vh] overflow-y-auto pr-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" style={{ color: "var(--id-text-muted)" }}>
          <AdminStatusBadge tone={statusMeta.tone} label={statusMeta.label} />
          <span>Dibuat {formatDateId(user.created_at ?? user.account.created_at)}</span>
          <span>Diaktivasi {formatDateId(user.account.activated_at)}</span>
          {user.account.disabled_reason ? <span>Alasan nonaktif: {user.account.disabled_reason}</span> : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField
            id="edit-staff-first-name"
            label="Nama depan"
            value={firstName}
            disabled={!actorIsSuperAdmin}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <FormField
            id="edit-staff-last-name"
            label="Nama belakang"
            value={lastName}
            disabled={!actorIsSuperAdmin}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="edit-staff-role" className="block text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
            Role
          </label>
          <select
            id="edit-staff-role"
            value={role}
            disabled={readOnlyAccess || isLastSuperAdmin}
            onChange={(e) => changeRole(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border text-[13px] outline-none disabled:opacity-60"
            style={SELECT_STYLE}
          >
            {roles.map((r) => (
              <option key={r.key} value={r.key} disabled={!actorIsSuperAdmin && r.key === SUPER_ADMIN_ROLE}>
                {r.name}
                {r.is_system ? "" : " (kustom)"}
              </option>
            ))}
          </select>
          {isLastSuperAdmin ? (
            <p className="text-xs" style={{ color: "#b45309" }}>
              Ini akun Super Admin terakhir, jadi perannya tidak bisa diturunkan.
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold" style={{ color: "var(--id-heading)" }}>
                Hak akses khusus akun ini
              </div>
              <div className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                {role === SUPER_ADMIN_ROLE
                  ? "Super Admin selalu memiliki akses penuh."
                  : "Bawaan mengikuti role. Ubah toggle hanya untuk pengecualian akun ini."}
              </div>
            </div>
            {overrideCount > 0 ? (
              <Button variant="secondary" size="small" onClick={() => setOverrides({})}>
                Kembalikan ke Bawaan Role ({overrideCount})
              </Button>
            ) : null}
          </div>
          <PermissionMatrix
            permissions={effective}
            basePermissions={role === SUPER_ADMIN_ROLE ? null : preset}
            onToggle={toggle}
            locked={role === SUPER_ADMIN_ROLE || readOnlyAccess}
            disabledKeys={isSelf ? ["module.team_access"] : []}
          />
        </div>

        {accessChanged ? (
          <FormField
            id="edit-staff-reason"
            label="Alasan perubahan role/hak akses (wajib, untuk audit log)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Ditugaskan shift packing & pickup kurir"
          />
        ) : null}
      </div>
    </AdminModal>
  )
}

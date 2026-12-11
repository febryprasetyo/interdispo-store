import { useCallback, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import type {
  AdminCredentialIssueResponse,
  InterdispoRole,
  PermissionKey,
  RbacUserRecord,
} from "./types"
import type { TeamFeedback } from "./use-team-access"

export interface CreateStaffInput {
  email: string
  first_name: string
  last_name: string
  role: InterdispoRole
}

export interface UpdateStaffInput {
  first_name: string
  last_name: string
  role: InterdispoRole
  overrides: Partial<Record<PermissionKey, boolean>>
  /** Required (min 5 chars) only when the role or overrides change. */
  reason: string
  accessChanged: boolean
}

export interface CredentialResult extends AdminCredentialIssueResponse {
  kind: "created" | "reset"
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

/**
 * Super Admin staff account actions: create, edit (name, role, per-user overrides), reset password,
 * enable/disable and delete. `onChanged` reloads the list afterwards.
 */
export function useStaffAccounts(params: {
  onChanged: () => Promise<void>
  setFeedback: (feedback: TeamFeedback) => void
}) {
  const { onChanged, setFeedback } = params
  const [busy, setBusy] = useState(false)
  const [credentialResult, setCredentialResult] = useState<CredentialResult | null>(null)

  const run = useCallback(
    async (fallback: string, action: () => Promise<string | null>): Promise<boolean> => {
      setBusy(true)
      setFeedback(null)
      try {
        const message = await action()
        await onChanged()
        if (message) setFeedback({ type: "success", text: message })
        return true
      } catch (error) {
        setFeedback({ type: "error", text: error instanceof Error ? error.message : fallback })
        return false
      } finally {
        setBusy(false)
      }
    },
    [onChanged, setFeedback]
  )

  const createStaff = useCallback(
    (input: CreateStaffInput) =>
      run("Gagal membuat akun staf.", async () => {
        const data = await sendJson<AdminCredentialIssueResponse>(
          "/admin/rbac/users",
          "POST",
          input,
          "Gagal membuat akun staf."
        )
        setCredentialResult({ ...data, kind: "created" })
        return null
      }),
    [run]
  )

  const updateStaff = useCallback(
    (user: RbacUserRecord, input: UpdateStaffInput) =>
      run("Gagal menyimpan perubahan akun.", async () => {
        const nameChanged =
          input.first_name.trim() !== (user.first_name ?? "") ||
          input.last_name.trim() !== (user.last_name ?? "")
        if (input.accessChanged && input.reason.trim().length < 5) {
          throw new Error("Isi alasan perubahan role/hak akses minimal 5 karakter.")
        }
        if (nameChanged) {
          await sendJson(
            `/admin/rbac/users/${user.id}/profile`,
            "POST",
            { first_name: input.first_name, last_name: input.last_name },
            "Gagal memperbarui nama staf."
          )
        }
        if (input.accessChanged) {
          await sendJson(
            `/admin/rbac/users/${user.id}`,
            "PATCH",
            { role: input.role, overrides: input.overrides, reason: input.reason.trim() },
            "Gagal menyimpan hak akses."
          )
        }
        return nameChanged || input.accessChanged
          ? `Perubahan akun ${user.email} tersimpan dan tercatat di audit log.`
          : "Tidak ada perubahan untuk disimpan."
      }),
    [run]
  )

  const resetPassword = useCallback(
    (user: RbacUserRecord) =>
      run("Gagal mereset kata sandi.", async () => {
        const data = await sendJson<AdminCredentialIssueResponse>(
          `/admin/rbac/users/${user.id}/reset-password`,
          "POST",
          {},
          "Gagal mereset kata sandi."
        )
        setCredentialResult({ ...data, kind: "reset" })
        return null
      }),
    [run]
  )

  const setAccountActive = useCallback(
    (user: RbacUserRecord, active: boolean, reason: string) =>
      run("Gagal mengubah status akun.", async () => {
        await sendJson(`/admin/rbac/users/${user.id}/status`, "POST", { active, reason }, "Gagal mengubah status akun.")
        return active
          ? `Akun ${user.email} diaktifkan kembali.`
          : `Akun ${user.email} dinonaktifkan. Sesi yang sedang berjalan akan ditolak.`
      }),
    [run]
  )

  const deleteStaff = useCallback(
    (user: RbacUserRecord, reason: string) =>
      run("Gagal menghapus akun staf.", async () => {
        await sendJson(`/admin/rbac/users/${user.id}`, "DELETE", { reason }, "Gagal menghapus akun staf.")
        return `Akun ${user.email} dihapus. Riwayat audit tetap tersimpan.`
      }),
    [run]
  )

  return {
    busy,
    credentialResult,
    clearCredentialResult: () => setCredentialResult(null),
    createStaff,
    updateStaff,
    resetPassword,
    setAccountActive,
    deleteStaff,
  }
}

import { useCallback, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import type {
  AdminCredentialIssueResponse,
  InterdispoRole,
  RbacUserRecord,
} from "./types"

export interface CreateStaffInput {
  email: string
  first_name: string
  last_name: string
  role: InterdispoRole
}

export interface CredentialResult extends AdminCredentialIssueResponse {
  kind: "created" | "reset"
}

type Feedback = (feedback: { type: "success" | "error" | "info"; text: string } | null) => void

async function postJson<T>(url: string, body: unknown, fallback: string): Promise<T> {
  const res = await rbacFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  })
  const data = (await res.json().catch(() => ({}))) as T & { message?: string }
  if (!res.ok) {
    throw new Error(data.message || fallback)
  }
  return data
}

/**
 * Super Admin staff account actions: create account, reset password, enable/disable.
 * Calls `onChanged` with the affected user id so the list can reload and keep the selection.
 */
export function useStaffAccounts(params: {
  onChanged: (userId: string) => Promise<void>
  setFeedback: Feedback
}) {
  const { onChanged, setFeedback } = params
  const [busy, setBusy] = useState(false)
  const [credentialResult, setCredentialResult] = useState<CredentialResult | null>(null)

  const createStaff = useCallback(
    async (input: CreateStaffInput): Promise<boolean> => {
      setBusy(true)
      setFeedback(null)
      try {
        const data = await postJson<AdminCredentialIssueResponse>(
          "/admin/rbac/users",
          input,
          "Gagal membuat akun staf."
        )
        await onChanged(data.user.id)
        setCredentialResult({ ...data, kind: "created" })
        return true
      } catch (error) {
        setFeedback({
          type: "error",
          text: error instanceof Error ? error.message : "Gagal membuat akun staf.",
        })
        return false
      } finally {
        setBusy(false)
      }
    },
    [onChanged, setFeedback]
  )

  const resetPassword = useCallback(
    async (user: RbacUserRecord): Promise<boolean> => {
      setBusy(true)
      setFeedback(null)
      try {
        const data = await postJson<AdminCredentialIssueResponse>(
          `/admin/rbac/users/${user.id}/reset-password`,
          {},
          "Gagal mereset kata sandi."
        )
        await onChanged(user.id)
        setCredentialResult({ ...data, kind: "reset" })
        return true
      } catch (error) {
        setFeedback({
          type: "error",
          text: error instanceof Error ? error.message : "Gagal mereset kata sandi.",
        })
        return false
      } finally {
        setBusy(false)
      }
    },
    [onChanged, setFeedback]
  )

  const setAccountActive = useCallback(
    async (user: RbacUserRecord, active: boolean, reason: string): Promise<boolean> => {
      setBusy(true)
      setFeedback(null)
      try {
        await postJson<{ user: RbacUserRecord }>(
          `/admin/rbac/users/${user.id}/status`,
          { active, reason },
          "Gagal mengubah status akun."
        )
        await onChanged(user.id)
        setFeedback({
          type: "success",
          text: active
            ? `Akun ${user.email} diaktifkan kembali.`
            : `Akun ${user.email} dinonaktifkan. Sesi yang sedang berjalan akan ditolak.`,
        })
        return true
      } catch (error) {
        setFeedback({
          type: "error",
          text: error instanceof Error ? error.message : "Gagal mengubah status akun.",
        })
        return false
      } finally {
        setBusy(false)
      }
    },
    [onChanged, setFeedback]
  )

  return {
    busy,
    credentialResult,
    clearCredentialResult: () => setCredentialResult(null),
    createStaff,
    resetPassword,
    setAccountActive,
  }
}

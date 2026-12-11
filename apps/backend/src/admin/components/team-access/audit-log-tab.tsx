import { formatDateId } from "../../lib/format"
import type { RbacAuditLogRecord, RbacRoleRecord } from "./types"

export interface AuditLogTabProps {
  logs: RbacAuditLogRecord[]
  loading: boolean
  onRefresh: () => void
  /** Current roles, used to show role names instead of keys. */
  roles: RbacRoleRecord[]
}

const ACCOUNT_EVENT_LABELS: Record<string, string> = {
  account_created: "Akun dibuat",
  account_activated: "Akun diaktivasi",
  account_disabled: "Akun dinonaktifkan",
  account_enabled: "Akun diaktifkan kembali",
  password_reset: "Kata sandi direset",
  password_changed: "Kata sandi diganti",
  account_deleted: "Akun dihapus",
  profile_updated: "Profil diubah",
  role_created: "Role dibuat",
  role_updated: "Hak akses role diubah",
  role_deleted: "Role dihapus",
}

export function AuditLogTab({ logs, loading, onRefresh, roles }: AuditLogTabProps) {
  const getRoleName = (role: string | undefined): string => {
    if (!role) return "Belum Diatur"
    return roles.find((r) => r.key === role)?.name ?? role
  }

  return (
    <div
      className="rounded-xl border overflow-hidden shadow-sm"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
      }}
    >
      <div
        className="px-5 py-4 flex items-center justify-between gap-3 border-b"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div>
          <h2
            className="text-sm font-bold"
            style={{ color: "var(--id-heading)" }}
          >
            Riwayat Akun & Hak Akses (Audit Log)
          </h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--id-text-muted)" }}>
            Pembuatan akun, aktivasi, reset kata sandi, perubahan status, peran, dan hak akses tercatat otomatis.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          Muat Ulang
        </button>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              style={{
                backgroundColor: "var(--id-table-head)",
                borderBottom: "1px solid var(--id-border)",
              }}
            >
              <th
                className="px-4 py-3 text-xs font-semibold uppercase"
                style={{ color: "var(--id-text-muted)" }}
              >
                Waktu
              </th>
              <th
                className="px-4 py-3 text-xs font-semibold uppercase"
                style={{ color: "var(--id-text-muted)" }}
              >
                Diubah Oleh
              </th>
              <th
                className="px-4 py-3 text-xs font-semibold uppercase"
                style={{ color: "var(--id-text-muted)" }}
              >
                Staf
              </th>
              <th
                className="px-4 py-3 text-xs font-semibold uppercase"
                style={{ color: "var(--id-text-muted)" }}
              >
                Ringkasan Perubahan
              </th>
              <th
                className="px-4 py-3 text-xs font-semibold uppercase"
                style={{ color: "var(--id-text-muted)" }}
              >
                Alasan
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-10 text-center text-xs"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Memuat riwayat audit log...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-10 text-center text-xs"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Belum ada catatan perubahan hak akses.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const accountEvent = log.event_type
                  ? ACCOUNT_EVENT_LABELS[log.event_type]
                  : undefined
                const prevRole = getRoleName(log.previous_access?.role)
                const nextRole = getRoleName(log.next_access.role)
                const nextOverrides = Object.entries(
                  log.next_access.overrides ?? {}
                )
                  .map(([k, v]) => `${k}=${v ? "ON" : "OFF"}`)
                  .join(", ")

                return (
                  <tr
                    key={log.id}
                    style={{ borderBottom: "1px solid var(--id-border)" }}
                  >
                    <td
                      className="px-4 py-3 text-xs font-mono whitespace-nowrap"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {formatDateId(log.created_at)}
                    </td>
                    <td
                      className="px-4 py-3 text-xs font-mono"
                      style={{ color: "var(--id-text)" }}
                    >
                      {log.actor_email}
                    </td>
                    <td
                      className="px-4 py-3 text-xs font-mono font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      {log.target_email}
                    </td>
                    <td className="px-4 py-3 text-xs space-y-1">
                      {accountEvent ? (
                        <div style={{ color: "var(--id-text)" }}>
                          <strong>{accountEvent}</strong> ({nextRole})
                        </div>
                      ) : (
                        <div style={{ color: "var(--id-text)" }}>
                          {prevRole} {"->"} <strong>{nextRole}</strong>
                        </div>
                      )}
                      {nextOverrides && !accountEvent ? (
                        <div
                          className="font-mono text-[11px]"
                          style={{ color: "var(--id-teal)" }}
                        >
                          Override: {nextOverrides}
                        </div>
                      ) : null}
                    </td>
                    <td
                      className="px-4 py-3 text-xs"
                      style={{ color: "var(--id-text)" }}
                    >
                      {log.reason}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

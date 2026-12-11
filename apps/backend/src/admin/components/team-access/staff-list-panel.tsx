import { Button } from "@medusajs/ui"
import { AdminStatusBadge } from "../ui"
import { PlusIcon, SearchIcon } from "../ui/admin-icons"
import {
  ACCOUNT_STATUS_META,
  ROLE_OPTIONS,
  type InterdispoRole,
  type RbacUserRecord,
} from "./types"

export interface StaffListPanelProps {
  users: RbacUserRecord[]
  selectedUserId: string | null
  onSelectUser: (id: string) => void
  searchQuery: string
  onSearchChange: (q: string) => void
  roleFilter: "all" | InterdispoRole
  onRoleFilterChange: (role: "all" | InterdispoRole) => void
  loading: boolean
  /** Shown only for Super Admin: opens the create-staff modal. */
  onCreateStaff?: () => void
}

function getRoleLabel(role: InterdispoRole): string {
  return ROLE_OPTIONS.find((opt) => opt.value === role)?.label ?? role
}

export function StaffListPanel({
  users,
  selectedUserId,
  onSelectUser,
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  loading,
  onCreateStaff,
}: StaffListPanelProps) {
  return (
    <div
      className="rounded-xl border p-4 space-y-3.5 shadow-sm"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
      }}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div
            className="text-xs font-mono font-bold uppercase tracking-wider"
            style={{ color: "var(--id-text-muted)" }}
          >
            Daftar Akun Staf ({users.length})
          </div>
          {onCreateStaff ? (
            <Button size="small" onClick={onCreateStaff}>
              <PlusIcon className="w-3.5 h-3.5" />
              Tambah Staf
            </Button>
          ) : null}
        </div>

        <div className="relative">
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--id-text-muted)" }}
          >
            <SearchIcon className="w-3.5 h-3.5" />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nama atau email staf..."
            className="w-full h-9 pl-8 pr-3 rounded-lg border text-xs outline-none"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          />
        </div>

        <select
          aria-label="Filter peran staf"
          value={roleFilter}
          onChange={(e) =>
            onRoleFilterChange(e.target.value as "all" | InterdispoRole)
          }
          className="w-full h-9 px-3 rounded-lg border text-xs font-medium outline-none cursor-pointer"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          <option value="all">Semua Peran</option>
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
        {loading ? (
          <div
            className="py-8 text-center text-xs"
            style={{ color: "var(--id-text-muted)" }}
          >
            Memuat daftar staf...
          </div>
        ) : users.length === 0 ? (
          <div
            className="py-8 text-center text-xs"
            style={{ color: "var(--id-text-muted)" }}
          >
            Tidak ada akun staf yang cocok.
          </div>
        ) : (
          users.map((user) => {
            const selected = user.id === selectedUserId
            const overrideCount = Object.keys(user.access.overrides).length
            const fullName = [user.first_name, user.last_name]
              .filter(Boolean)
              .join(" ")
              .trim()

            return (
              <button
                key={user.id}
                type="button"
                onClick={() => onSelectUser(user.id)}
                className="w-full text-left rounded-lg border p-3 transition-colors cursor-pointer space-y-1.5"
                style={{
                  backgroundColor: selected
                    ? "var(--id-tint)"
                    : "var(--id-surface-subtle)",
                  borderColor: selected
                    ? "var(--id-primary)"
                    : "var(--id-border)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-bold truncate"
                    style={{ color: "var(--id-heading)" }}
                  >
                    {fullName || user.email}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold shrink-0"
                    style={
                      user.access.isSuperAdmin
                        ? {
                            backgroundColor: "rgba(1, 78, 162, 0.14)",
                            color: "var(--id-primary)",
                          }
                        : overrideCount > 0
                          ? {
                              backgroundColor: "var(--id-badge-teal-bg)",
                              color: "var(--id-teal)",
                            }
                          : {
                              backgroundColor: "var(--id-surface)",
                              color: "var(--id-text-muted)",
                              border: "1px solid var(--id-border)",
                            }
                    }
                  >
                    {user.access.isSuperAdmin
                      ? "Full"
                      : overrideCount > 0
                        ? `+${overrideCount} Custom`
                        : "Default"}
                  </span>
                </div>

                <div
                  className="text-[11px] font-mono truncate"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  {user.email}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: "var(--id-text-muted)" }}
                  >
                    {getRoleLabel(user.access.role)}
                  </span>
                  {user.account.status !== "active" ? (
                    <AdminStatusBadge
                      tone={ACCOUNT_STATUS_META[user.account.status].tone}
                      label={ACCOUNT_STATUS_META[user.account.status].label}
                    />
                  ) : null}
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}

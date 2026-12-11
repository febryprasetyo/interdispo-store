import { Button } from "@medusajs/ui"
import type { ReactNode } from "react"
import { formatDateId } from "../../lib/format"
import {
  AdminDataTable,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminKpiStrip,
  AdminStatusBadge,
  Key,
  LockClosedSolid,
  LockOpenSolid,
  PencilSquare,
  Plus,
  Trash,
  type AdminDataColumn,
} from "../ui"
import type { AccountDialogKind } from "./account-action-dialogs"
import { ACCOUNT_STATUS_META, SUPER_ADMIN_ROLE, type RbacRoleRecord, type RbacUserRecord } from "./types"
import type { StatusFilter } from "./use-team-access"

export interface StaffUsersTabProps {
  users: RbacUserRecord[]
  allUsers: RbacUserRecord[]
  roles: RbacRoleRecord[]
  loading: boolean
  currentUserId?: string
  actorIsSuperAdmin: boolean
  searchQuery: string
  onSearchChange: (value: string) => void
  roleFilter: string
  onRoleFilterChange: (value: string) => void
  statusFilter: StatusFilter
  onStatusFilterChange: (value: StatusFilter) => void
  onCreate?: () => void
  onEdit: (user: RbacUserRecord) => void
  onAction: (user: RbacUserRecord, kind: AccountDialogKind) => void
}

const SELECT_CLASS = "h-8 rounded-md border px-2 text-[13px] outline-none"
const SELECT_STYLE = { backgroundColor: "var(--id-surface)", borderColor: "var(--id-border)", color: "var(--id-text)" }

function displayName(user: RbacUserRecord): string {
  return [user.first_name, user.last_name].filter(Boolean).join(" ") || user.email.split("@")[0]
}

function IconAction(props: { label: string; onClick: () => void; disabled?: boolean; tone?: "danger" | "success"; children: ReactNode }) {
  const color = props.disabled
    ? "var(--id-text-muted)"
    : props.tone === "danger"
      ? "var(--id-danger)"
      : props.tone === "success"
        ? "var(--id-teal)"
        : "var(--id-text)"
  return (
    <button
      type="button"
      title={props.label}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-[var(--id-surface-subtle)] disabled:cursor-not-allowed disabled:opacity-35"
      style={{ color }}
    >
      {props.children}
    </button>
  )
}

/** "Daftar Pengguna" tab: KPI strip, filters and the staff account table with row actions. */
export function StaffUsersTab(props: StaffUsersTabProps) {
  const { allUsers, roles, currentUserId, actorIsSuperAdmin } = props
  const count = (status: string) => allUsers.filter((u) => u.account.status === status).length

  const columns: AdminDataColumn<RbacUserRecord>[] = [
    {
      key: "account",
      header: "Akun Pengguna",
      render: (user) => (
        <div className="flex items-center gap-3 py-1">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
            style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)" }}
          >
            {displayName(user).charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[13px] font-semibold" style={{ color: "var(--id-heading)" }}>
                {displayName(user)}
              </span>
              {user.id === currentUserId ? <AdminStatusBadge tone="info" label="Anda" /> : null}
            </div>
            <div className="truncate text-xs" style={{ color: "var(--id-text-muted)" }}>
              {user.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (user) => {
        const overrides = user.access.isSuperAdmin ? 0 : Object.keys(user.access.overrides).length
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <AdminStatusBadge tone={user.access.role === SUPER_ADMIN_ROLE ? "danger" : "neutral"} label={user.access.roleLabel} />
            {overrides > 0 ? (
              <span className="text-[11px] font-medium" style={{ color: "var(--id-teal)" }}>
                +{overrides} khusus
              </span>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "status",
      header: "Status",
      render: (user) => {
        const meta = ACCOUNT_STATUS_META[user.account.status]
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "created_at",
      header: "Tanggal Dibuat",
      mono: true,
      render: (user) => formatDateId(user.created_at ?? user.account.created_at),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (user) => {
        const isSelf = user.id === currentUserId
        const isDisabled = user.account.status === "disabled"
        const canEdit = actorIsSuperAdmin || !user.access.isSuperAdmin
        return (
          <div className="flex items-center justify-end gap-0.5">
            {actorIsSuperAdmin ? (
              <IconAction
                label={user.account.status === "pending_activation" ? "Kirim ulang aktivasi" : "Reset kata sandi"}
                disabled={isSelf || isDisabled}
                onClick={() => props.onAction(user, "reset")}
              >
                <Key className="h-4 w-4" />
              </IconAction>
            ) : null}
            <IconAction label="Edit akun" disabled={!canEdit} onClick={() => props.onEdit(user)}>
              <PencilSquare className="h-4 w-4" />
            </IconAction>
            {actorIsSuperAdmin ? (
              <>
                <IconAction
                  label={isDisabled ? "Aktifkan akun" : "Nonaktifkan akun"}
                  tone={isDisabled ? "success" : undefined}
                  disabled={isSelf}
                  onClick={() => props.onAction(user, "status")}
                >
                  {isDisabled ? <LockOpenSolid className="h-4 w-4" /> : <LockClosedSolid className="h-4 w-4" />}
                </IconAction>
                <IconAction label="Hapus akun" tone="danger" disabled={isSelf} onClick={() => props.onAction(user, "delete")}>
                  <Trash className="h-4 w-4" />
                </IconAction>
              </>
            ) : null}
          </div>
        )
      },
    },
  ]

  return (
    <div className="flex flex-col gap-y-4">
      <AdminKpiStrip
        loading={props.loading}
        items={[
          { label: "Total Akun", value: allUsers.length, sub: "Akun staf terdaftar" },
          { label: "Aktif", value: count("active"), sub: "Bisa login ke Admin" },
          { label: "Nonaktif", value: count("disabled"), sub: "Akses dicabut sementara" },
          { label: "Menunggu Aktivasi", value: count("pending_activation"), sub: `${roles.length} role terkonfigurasi` },
        ]}
      />

      <AdminFilterToolbar
        search={{ value: props.searchQuery, onChange: props.onSearchChange, placeholder: "Cari nama atau email..." }}
        filters={
          <>
            <select
              aria-label="Filter role"
              value={props.roleFilter}
              onChange={(e) => props.onRoleFilterChange(e.target.value)}
              className={SELECT_CLASS}
              style={SELECT_STYLE}
            >
              <option value="all">Semua Role ({roles.length})</option>
              {roles.map((role) => (
                <option key={role.key} value={role.key}>
                  {role.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter status"
              value={props.statusFilter}
              onChange={(e) => props.onStatusFilterChange(e.target.value as StatusFilter)}
              className={SELECT_CLASS}
              style={SELECT_STYLE}
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="pending_activation">Menunggu Aktivasi</option>
              <option value="disabled">Nonaktif</option>
            </select>
          </>
        }
        actions={
          props.onCreate ? (
            <Button size="small" onClick={props.onCreate}>
              <Plus className="h-4 w-4" />
              Tambah Staf
            </Button>
          ) : null
        }
      />

      <AdminDataTable
        columns={columns}
        rows={props.users}
        getRowId={(user) => user.id}
        loading={props.loading}
        empty={<AdminEmptyState title="Tidak ada akun yang cocok" description="Ubah kata kunci atau filter role/status." />}
      />
    </div>
  )
}

import { ToggleSwitch } from "../ui"
import {
  ACTION_PARENTS,
  MODULE_DESCRIPTORS,
  ROLE_OPTIONS,
  SENSITIVE_ACTION_DESCRIPTORS,
  type InterdispoRole,
  type PermissionKey,
  type RbacUserRecord,
  type TeamAccessPresetMap,
  type ToggleBadgeKind,
} from "./types"

export interface PermissionEditorPanelProps {
  selectedUser: RbacUserRecord | null
  currentUserId: string | undefined
  actorIsSuperAdmin: boolean
  superAdminCount: number
  presets: TeamAccessPresetMap | null
  draftRole: InterdispoRole
  onChangeRole: (role: InterdispoRole) => void
  draftOverrides: Partial<Record<PermissionKey, boolean>>
  effectivePermissions: Record<PermissionKey, boolean> | null
  onTogglePermission: (key: PermissionKey, nextVal: boolean) => void
  onResetToDefault: () => void
  reason: string
  onChangeReason: (value: string) => void
  onSave: () => void
  saving: boolean
}

function StatusPill({ kind }: { kind: ToggleBadgeKind }) {
  if (kind === "custom_on") {
    return (
      <span
        className="px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0"
        style={{
          backgroundColor: "var(--id-badge-teal-bg)",
          border: "1px solid var(--id-badge-teal-border)",
          color: "var(--id-teal)",
        }}
      >
        Custom ON
      </span>
    )
  }
  if (kind === "custom_off") {
    return (
      <span
        className="px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0"
        style={{
          backgroundColor: "rgba(217, 119, 6, 0.14)",
          border: "1px solid rgba(217, 119, 6, 0.35)",
          color: "#d97706",
        }}
      >
        Custom OFF
      </span>
    )
  }
  if (kind === "parent_off") {
    return (
      <span
        className="px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0"
        style={{
          backgroundColor: "rgba(220, 38, 38, 0.12)",
          border: "1px solid rgba(220, 38, 38, 0.28)",
          color: "#dc2626",
        }}
      >
        Induk OFF
      </span>
    )
  }
  return (
    <span
      className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold shrink-0"
      style={{
        backgroundColor: "var(--id-surface)",
        border: "1px solid var(--id-border)",
        color: "var(--id-text-muted)",
      }}
    >
      Default
    </span>
  )
}

export function PermissionEditorPanel({
  selectedUser,
  currentUserId,
  actorIsSuperAdmin,
  superAdminCount,
  presets,
  draftRole,
  onChangeRole,
  draftOverrides,
  effectivePermissions,
  onTogglePermission,
  onResetToDefault,
  reason,
  onChangeReason,
  onSave,
  saving,
}: PermissionEditorPanelProps) {
  if (!selectedUser || !presets || !effectivePermissions) {
    return (
      <div
        className="rounded-xl border p-8 text-center text-sm"
        style={{
          backgroundColor: "var(--id-surface)",
          borderColor: "var(--id-border)",
          color: "var(--id-text-muted)",
        }}
      >
        Pilih salah satu akun staf di sebelah kiri untuk mengatur hak aksesnya.
      </div>
    )
  }

  const isLastSuperAdmin =
    selectedUser.access.isSuperAdmin && superAdminCount <= 1
  const isEditingSelf = currentUserId === selectedUser.id
  const cannotEditTarget =
    !actorIsSuperAdmin &&
    (selectedUser.access.isSuperAdmin || draftRole === "super_admin")
  const overrideCount = Object.keys(draftOverrides).length

  return (
    <div
      className="rounded-xl border p-5 space-y-5 shadow-sm"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
      }}
    >
      {/* Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div>
          <div
            className="text-xs font-mono font-bold uppercase tracking-wider"
            style={{ color: "var(--id-text-muted)" }}
          >
            Editor Hak Akses
          </div>
          <h2
            className="text-base font-bold mt-0.5"
            style={{ color: "var(--id-heading)" }}
          >
            {selectedUser.email}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="px-2.5 py-1 rounded-md text-xs font-mono font-semibold"
            style={{
              backgroundColor: "var(--id-tint)",
              color: "var(--id-primary)",
            }}
          >
            {draftRole === "super_admin"
              ? "Akses Penuh Terkunci"
              : `${overrideCount} Override Aktif`}
          </span>
          {draftRole !== "super_admin" && overrideCount > 0 ? (
            <button
              type="button"
              onClick={onResetToDefault}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderColor: "var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              Reset ke Default Role
            </button>
          ) : null}
        </div>
      </div>

      {/* Role Selector */}
      <div className="space-y-2">
        <div
          className="text-xs font-mono font-bold uppercase tracking-wider"
          style={{ color: "var(--id-text-muted)" }}
        >
          Role Utama (Preset Default)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {ROLE_OPTIONS.map((opt) => {
            const active = draftRole === opt.value
            const optionDisabled =
              (isLastSuperAdmin && opt.value !== "super_admin") ||
              (!actorIsSuperAdmin && opt.value === "super_admin") ||
              cannotEditTarget

            return (
              <button
                key={opt.value}
                type="button"
                disabled={optionDisabled}
                onClick={() => onChangeRole(opt.value)}
                className="text-left rounded-lg border p-3 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: active
                    ? "var(--id-tint)"
                    : "var(--id-surface-subtle)",
                  borderColor: active
                    ? "var(--id-primary)"
                    : "var(--id-border)",
                }}
              >
                <div
                  className="text-xs font-bold"
                  style={{ color: "var(--id-heading)" }}
                >
                  {opt.label}
                </div>
                <div
                  className="text-[11px] mt-1 leading-snug"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  {opt.summary}
                </div>
              </button>
            )
          })}
        </div>
        {isLastSuperAdmin ? (
          <p className="text-xs" style={{ color: "#d97706" }}>
            Akun ini adalah Super Admin terakhir sehingga role tidak dapat
            diturunkan.
          </p>
        ) : null}
      </div>

      {/* Bagian A: Module Toggles */}
      <div className="space-y-2.5">
        <div
          className="text-xs font-mono font-bold uppercase tracking-wider"
          style={{ color: "var(--id-text-muted)" }}
        >
          Bagian A — Akses Modul Menu (10 Modul)
        </div>
        <div className="space-y-2">
          {MODULE_DESCRIPTORS.map((mod) => {
            const checked = effectivePermissions[mod.key]
            const presetVal = presets[draftRole][mod.key]
            const kind: ToggleBadgeKind =
              draftRole === "super_admin" || checked === presetVal
                ? "default"
                : checked
                  ? "custom_on"
                  : "custom_off"
            const disabled =
              draftRole === "super_admin" ||
              cannotEditTarget ||
              (isEditingSelf && mod.key === "module.team_access")

            return (
              <div key={mod.key} className="flex items-center gap-2.5">
                <div className="flex-1 min-w-0">
                  <ToggleSwitch
                    checked={checked}
                    onChange={(next) => onTogglePermission(mod.key, next)}
                    label={mod.label}
                    description={mod.description}
                    disabled={disabled}
                  />
                </div>
                <StatusPill kind={kind} />
              </div>
            )
          })}
        </div>
      </div>

      {/* Bagian B: Sensitive Action Toggles */}
      <div className="space-y-2.5">
        <div
          className="text-xs font-mono font-bold uppercase tracking-wider"
          style={{ color: "var(--id-text-muted)" }}
        >
          Bagian B — Aksi Sensitif Granular (7 Aksi)
        </div>
        <div className="space-y-2">
          {SENSITIVE_ACTION_DESCRIPTORS.map((action) => {
            const parents = ACTION_PARENTS[action.key]
            const anyParentOn = parents.some((p) => effectivePermissions[p])
            const checked = anyParentOn ? effectivePermissions[action.key] : false
            const presetVal = presets[draftRole][action.key]
            const kind: ToggleBadgeKind = !anyParentOn
              ? "parent_off"
              : draftRole === "super_admin" || checked === presetVal
                ? "default"
                : checked
                  ? "custom_on"
                  : "custom_off"
            const disabled =
              draftRole === "super_admin" || cannotEditTarget || !anyParentOn

            return (
              <div key={action.key} className="flex items-center gap-2.5">
                <div className="flex-1 min-w-0">
                  <ToggleSwitch
                    checked={checked}
                    onChange={(next) => onTogglePermission(action.key, next)}
                    label={action.label}
                    description={
                      anyParentOn
                        ? action.description
                        : `${action.description} (Aktifkan modul induk terlebih dahulu)`
                    }
                    disabled={disabled}
                  />
                </div>
                <StatusPill kind={kind} />
              </div>
            )
          })}
        </div>
      </div>

      {/* Audit Reason + Save */}
      <div
        className="pt-4 border-t space-y-3"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div className="space-y-1.5">
          <label
            htmlFor="rbac-audit-reason"
            className="block text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Alasan Perubahan (Wajib untuk Audit Log)
          </label>
          <input
            id="rbac-audit-reason"
            type="text"
            value={reason}
            onChange={(e) => onChangeReason(e.target.value)}
            placeholder="Contoh: Penugasan shift packing & request pickup Biteship"
            className="w-full h-10 px-3 rounded-lg border text-xs outline-none"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          />
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={saving || cannotEditTarget}
            onClick={onSave}
            className="px-4 py-2.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: "var(--id-primary)" }}
          >
            {saving ? "Menyimpan Hak Akses..." : "Simpan Hak Akses"}
          </button>
        </div>
      </div>
    </div>
  )
}

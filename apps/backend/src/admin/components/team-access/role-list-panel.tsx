import { Button } from "@medusajs/ui"
import { AdminSkeleton, LockClosedSolid, Plus } from "../ui"
import { countEnabledPermissions, type RbacRoleRecord } from "./types"
import { NEW_ROLE_KEY } from "./use-role-editor"

export interface RoleListPanelProps {
  roles: RbacRoleRecord[]
  loading: boolean
  selectedKey: string | null
  onSelect: (key: string) => void
  onCreate?: () => void
}

function Chip({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "primary" }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-mono font-semibold"
      style={{
        backgroundColor: tone === "primary" ? "var(--id-tint)" : "var(--id-surface-subtle)",
        border: "1px solid var(--id-border)",
        color: tone === "primary" ? "var(--id-primary)" : "var(--id-text-muted)",
      }}
    >
      {children}
    </span>
  )
}

/** Left column of "Role & Hak Akses": configured roles with permission and account counts. */
export function RoleListPanel({ roles, loading, selectedKey, onSelect, onCreate }: RoleListPanelProps) {
  return (
    <div
      className="rounded-xl border shadow-sm overflow-hidden"
      style={{ backgroundColor: "var(--id-surface)", borderColor: "var(--id-border)" }}
    >
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3" style={{ borderColor: "var(--id-border)" }}>
        <div>
          <div className="text-sm font-semibold" style={{ color: "var(--id-heading)" }}>
            Role Terkonfigurasi
          </div>
          <div className="text-xs" style={{ color: "var(--id-text-muted)" }}>
            Pilih role untuk mengatur hak aksesnya
          </div>
        </div>
        {onCreate ? (
          <Button size="small" onClick={onCreate}>
            <Plus className="h-4 w-4" />
            Role Baru
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 p-3 max-h-[70vh] overflow-y-auto">
        {loading && roles.length === 0 ? <AdminSkeleton lines={4} height={18} /> : null}
        {selectedKey === NEW_ROLE_KEY ? (
          <div
            className="rounded-lg border-2 border-dashed px-3 py-3 text-[13px] font-semibold"
            style={{ borderColor: "var(--id-primary)", color: "var(--id-primary)", backgroundColor: "var(--id-tint)" }}
          >
            Role baru (belum disimpan)
          </div>
        ) : null}
        {roles.map((role) => {
          const active = role.key === selectedKey
          return (
            <button
              key={role.key}
              type="button"
              onClick={() => onSelect(role.key)}
              className="rounded-lg border px-3 py-3 text-left transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? "var(--id-tint)" : "var(--id-surface)",
                borderColor: active ? "var(--id-primary)" : "var(--id-border)",
                boxShadow: active ? "inset 3px 0 0 var(--id-primary)" : undefined,
              }}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[13px] font-semibold" style={{ color: active ? "var(--id-primary)" : "var(--id-heading)" }}>
                  {role.name}
                </span>
                {role.is_system ? (
                  <Chip>
                    <LockClosedSolid className="h-3 w-3" />
                    Sistem
                  </Chip>
                ) : (
                  <Chip tone="primary">Kustom</Chip>
                )}
              </div>
              <div className="mt-0.5 text-[11px] font-mono" style={{ color: "var(--id-text-muted)" }}>
                {role.key}
              </div>
              {role.description ? (
                <div className="mt-1 text-xs leading-snug" style={{ color: "var(--id-text)" }}>
                  {role.description}
                </div>
              ) : null}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Chip tone={role.is_super_admin ? "primary" : "neutral"}>
                  {role.is_super_admin ? "Akses penuh (wildcard)" : `${countEnabledPermissions(role.permissions)} izin aktif`}
                </Chip>
                <Chip>{role.user_count} akun</Chip>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

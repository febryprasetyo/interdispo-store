import { ToggleSwitch } from "../ui"
import {
  ACTION_PARENTS,
  MODULE_DESCRIPTORS,
  SENSITIVE_ACTION_DESCRIPTORS,
  type PermissionKey,
  type ToggleBadgeKind,
} from "./types"

export interface PermissionMatrixProps {
  /** Effective permissions shown by the toggles. */
  permissions: Record<PermissionKey, boolean>
  /**
   * Role preset to compare against. When given, each row shows a pill (Bawaan / Diizinkan Khusus /
   * Dicabut Khusus) — used for per-user overrides. Omit it when editing the role preset itself.
   */
  basePermissions?: Record<PermissionKey, boolean> | null
  onToggle: (key: PermissionKey, next: boolean) => void
  /** Every toggle read-only (Super Admin wildcard, or the viewer may not edit). */
  locked?: boolean
  /** Individual keys that stay read-only (e.g. own module.team_access). */
  disabledKeys?: PermissionKey[]
}

const PILL_STYLES: Record<ToggleBadgeKind, { label: string; bg: string; border: string; color: string }> = {
  default: { label: "Bawaan", bg: "var(--id-surface)", border: "var(--id-border)", color: "var(--id-text-muted)" },
  custom_on: {
    label: "Diizinkan Khusus",
    bg: "var(--id-badge-teal-bg)",
    border: "var(--id-badge-teal-border)",
    color: "var(--id-teal)",
  },
  custom_off: { label: "Dicabut Khusus", bg: "rgba(217, 119, 6, 0.14)", border: "rgba(217, 119, 6, 0.35)", color: "#b45309" },
  parent_off: { label: "Menu Nonaktif", bg: "rgba(220, 38, 38, 0.10)", border: "rgba(220, 38, 38, 0.28)", color: "#dc2626" },
}

function StatusPill({ kind }: { kind: ToggleBadgeKind }) {
  const style = PILL_STYLES[kind]
  return (
    <span
      className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold shrink-0"
      style={{ backgroundColor: style.bg, border: `1px solid ${style.border}`, color: style.color }}
    >
      {style.label}
    </span>
  )
}

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--id-border)" }}>
      <div
        className="px-4 py-3 border-b"
        style={{ backgroundColor: "var(--id-surface-subtle)", borderColor: "var(--id-border)" }}
      >
        <div className="text-[13px] font-semibold" style={{ color: "var(--id-heading)" }}>
          {title}
        </div>
        <div className="text-[11px] font-mono mt-0.5" style={{ color: "var(--id-text-muted)" }}>
          {hint}
        </div>
      </div>
      <div className="space-y-2 p-3">{children}</div>
    </div>
  )
}

/** Module + sensitive-action toggle matrix shared by the staff edit dialog and the role editor. */
export function PermissionMatrix({
  permissions,
  basePermissions,
  onToggle,
  locked = false,
  disabledKeys = [],
}: PermissionMatrixProps) {
  const disabled = new Set(disabledKeys)
  const moduleOn = MODULE_DESCRIPTORS.filter((mod) => permissions[mod.key]).length
  const actionOn = SENSITIVE_ACTION_DESCRIPTORS.filter((action) => permissions[action.key]).length

  const pillFor = (key: PermissionKey, parentOff = false): ToggleBadgeKind | null => {
    if (parentOff) return basePermissions === undefined ? null : "parent_off"
    if (!basePermissions) return null
    if (permissions[key] === basePermissions[key]) return "default"
    return permissions[key] ? "custom_on" : "custom_off"
  }

  return (
    <div className="space-y-4">
      <Section title="Akses Menu" hint={`${moduleOn} dari ${MODULE_DESCRIPTORS.length} menu aktif`}>
        {MODULE_DESCRIPTORS.map((mod) => {
          const pill = pillFor(mod.key)
          return (
            <div key={mod.key} className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <ToggleSwitch
                  checked={permissions[mod.key]}
                  onChange={(next) => onToggle(mod.key, next)}
                  label={mod.label}
                  description={mod.description}
                  disabled={locked || disabled.has(mod.key)}
                />
              </div>
              {pill ? <StatusPill kind={pill} /> : null}
            </div>
          )
        })}
      </Section>

      <Section
        title="Aksi Sensitif"
        hint={`${actionOn} dari ${SENSITIVE_ACTION_DESCRIPTORS.length} aksi aktif · butuh menu induk aktif`}
      >
        {SENSITIVE_ACTION_DESCRIPTORS.map((action) => {
          const parentOn = ACTION_PARENTS[action.key].some((parent) => permissions[parent])
          const pill = pillFor(action.key, !parentOn)
          return (
            <div key={action.key} className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <ToggleSwitch
                  checked={parentOn ? permissions[action.key] : false}
                  onChange={(next) => onToggle(action.key, next)}
                  label={action.label}
                  description={
                    parentOn ? action.description : `${action.description} (Aktifkan menu induk terlebih dahulu)`
                  }
                  disabled={locked || !parentOn || disabled.has(action.key)}
                />
              </div>
              {pill ? <StatusPill kind={pill} /> : null}
            </div>
          )
        })}
      </Section>
    </div>
  )
}

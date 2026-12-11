import type { ReactNode } from "react"
import { DocumentText, ShieldCheck, Users } from "../ui"

export type TeamAccessTab = "users" | "roles" | "audit"

export interface TeamAccessTabsProps {
  value: TeamAccessTab
  onChange: (tab: TeamAccessTab) => void
  userCount: number
  roleCount: number
}

/** Underlined page tabs for "Tim & Hak Akses": Daftar Pengguna, Role & Hak Akses, Audit Log. */
export function TeamAccessTabs({ value, onChange, userCount, roleCount }: TeamAccessTabsProps) {
  const tabs: Array<{ id: TeamAccessTab; label: string; icon: ReactNode; count?: number }> = [
    { id: "users", label: "Daftar Pengguna", icon: <Users className="h-4 w-4" />, count: userCount },
    { id: "roles", label: "Role & Hak Akses", icon: <ShieldCheck className="h-4 w-4" />, count: roleCount },
    { id: "audit", label: "Audit Log", icon: <DocumentText className="h-4 w-4" /> },
  ]

  return (
    <div role="tablist" aria-label="Tim & Hak Akses" className="flex gap-1 border-b" style={{ borderColor: "var(--id-border)" }}>
      {tabs.map((tab) => {
        const active = tab.id === value
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className="-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer"
            style={{
              borderColor: active ? "var(--id-primary)" : "transparent",
              color: active ? "var(--id-primary)" : "var(--id-text-muted)",
            }}
          >
            {tab.icon}
            {tab.label}
            {tab.count !== undefined ? (
              <span
                className="rounded-full px-1.5 py-0.5 text-[10.5px] font-mono"
                style={{
                  backgroundColor: active ? "var(--id-tint)" : "var(--id-surface-subtle)",
                  border: "1px solid var(--id-border)",
                }}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

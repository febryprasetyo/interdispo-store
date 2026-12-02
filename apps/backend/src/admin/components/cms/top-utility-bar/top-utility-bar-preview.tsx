import type { TopUtilityBarConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { CmsIcon } from "../shared"
import { UTILITY_ACCENTS } from "./top-utility-bar-editor"

const VISIBILITY_LABEL = { always: "Semua layar", md: "Tablet+", lg: "Desktop" } as const

export function TopUtilityBarPreview({ value }: { value: TopUtilityBarConfig }) {
  if (!value.enabled) {
    return (
      <p className="text-xs py-6 text-center rounded-xl" style={{ color: "var(--id-text-muted)", border: "1px dashed var(--id-border)" }}>
        Bilah informasi atas disembunyikan dari storefront.
      </p>
    )
  }
  const items = value.items.filter((i) => i.isActive).sort((a, b) => a.sortOrder - b.sortOrder)
  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[10px]" style={{ backgroundColor: "#01244D", color: "#ffffff" }}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {items.map((item) => (
            <span key={item.id} className="inline-flex items-center gap-1">
              <span style={{ color: UTILITY_ACCENTS.find((a) => a.value === item.iconColorClass)?.hex ?? "#05B2B0" }}>
                <CmsIcon name={item.iconName} className="w-3 h-3" />
              </span>
              <span className={item.href ? "underline" : undefined}>{item.text}</span>
            </span>
          ))}
        </div>
        {value.statusPill.enabled ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold" style={{ backgroundColor: "rgba(255,255,255,0.15)" }}>
            <span className={`w-1.5 h-1.5 rounded-full ${value.statusPill.showPulse ? "animate-pulse" : ""}`} style={{ backgroundColor: value.statusPill.dotColor }} />
            {value.statusPill.label}
          </span>
        ) : null}
      </div>
      <ul className="text-[11px] flex flex-col gap-0.5" style={{ color: "var(--id-text-muted)" }}>
        {items.map((item) => (
          <li key={item.id}>
            {item.text}: {VISIBILITY_LABEL[item.visibility]}
          </li>
        ))}
      </ul>
    </div>
  )
}

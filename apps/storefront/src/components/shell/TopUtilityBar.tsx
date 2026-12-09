import Link from "next/link"
import type { TopUtilityBarConfig } from "@/lib/api/types"
import { isSafeHref, resolveCmsIcon } from "@/lib/cms/icon-map"

const VISIBILITY_CLASS = {
  always: "inline-flex",
  md: "hidden md:inline-flex",
  lg: "hidden lg:inline-flex",
} as const

export function TopUtilityBar({ config }: { config: TopUtilityBarConfig }) {
  if (!config.enabled) return null
  const items = config.items.filter((i) => i.isActive).sort((a, b) => a.sortOrder - b.sortOrder)
  const pill = config.statusPill

  return (
    <div className="hidden md:block bg-brand-navy text-white text-xs border-b border-white/10">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {items.map((item, index) => {
            const Icon = resolveCmsIcon(item.iconName)
            const className = `${VISIBILITY_CLASS[item.visibility] ?? "inline-flex"} items-center gap-1.5 ${
              index === 0 ? "font-medium text-white" : "text-slate-200"
            }`
            const content = (
              <>
                <Icon className={`w-3.5 h-3.5 shrink-0 ${item.iconColorClass}`} aria-hidden="true" />
                <span>{item.text}</span>
              </>
            )
            return isSafeHref(item.href) ? (
              <Link key={item.id} href={item.href} className={`${className} hover:text-white hover:underline`}>
                {content}
              </Link>
            ) : (
              <span key={item.id} className={className}>
                {content}
              </span>
            )
          })}
        </div>

        {pill.enabled && pill.label ? (
          <div className="hidden sm:flex items-center gap-4 text-slate-200">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold text-white">
              <span
                className={`w-2 h-2 rounded-full ${pill.showPulse ? "animate-pulse" : ""}`}
                style={{ backgroundColor: pill.dotColor }}
              />
              {pill.label}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

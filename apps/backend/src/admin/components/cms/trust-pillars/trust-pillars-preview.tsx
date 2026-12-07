import type { TrustPillarsConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { CmsIcon } from "../shared"
import { findPillarPalette } from "./trust-pillars-editor"

export function TrustPillarsPreview({ value }: { value: TrustPillarsConfig }) {
  const items = value.items.filter((i) => i.isActive).sort((a, b) => a.sortOrder - b.sortOrder)
  if (items.length === 0) {
    return (
      <p className="text-xs py-8 text-center" style={{ color: "var(--id-text-muted)" }}>
        Tidak ada kartu aktif. Bagian ini disembunyikan di storefront.
      </p>
    )
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl" style={{ backgroundColor: "#F8FAFC" }}>
      {items.map((item) => {
        const palette = findPillarPalette(item)
        return (
          <div key={item.id} className="flex items-start gap-3 p-3 rounded-xl bg-white" style={{ border: "1px solid #E2E8F0" }}>
            <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: palette.bg, color: palette.fg }}>
              <CmsIcon name={item.iconName} className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold leading-snug" style={{ color: "#01244D" }}>
                {item.title}
              </p>
              <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: "#475569" }}>
                {item.description}
              </p>
              {item.href ? (
                <p className="text-[10px] mt-1 font-mono truncate" style={{ color: "#014EA2" }}>
                  &rarr; {item.href}
                </p>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}

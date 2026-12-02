import type { StoreLocationConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { CmsIcon } from "../shared"

/** Compact preview of /lokasi-toko: header, 2A (7 col) + 2B (5 col), and the guarantees grid. */
export function StoreLocationPreview({ value }: { value: StoreLocationConfig }) {
  const { header, warehouseCard: w, csCard: cs, guaranteesSection: g } = value
  const card = { backgroundColor: "#ffffff", border: "1px solid #E2E8F0" }
  return (
    <div className="rounded-xl overflow-hidden text-[10px]" style={{ backgroundColor: "#F8FAFC", border: "1px solid var(--id-border)" }}>
      <div className="p-3" style={{ backgroundColor: "#EEF5FC" }}>
        <span className="px-2 py-0.5 rounded-full bg-white font-bold" style={{ color: "#014EA2" }}>
          {header.badge}
        </span>
        <p className="mt-1.5 text-sm font-extrabold" style={{ color: "#01244D" }}>
          {header.title}
        </p>
        <p className="mt-0.5 line-clamp-2" style={{ color: "#475569" }}>
          {header.description}
        </p>
      </div>
      <div className="p-3 grid grid-cols-12 gap-2">
        <div className="col-span-7 rounded-lg p-2.5 flex flex-col gap-1" style={card}>
          <p className="font-bold" style={{ color: "#01244D" }}>
            {w.title}
          </p>
          <p className="font-semibold" style={{ color: "#014EA2" }}>
            {w.locationName}
          </p>
          <p className="line-clamp-3" style={{ color: "#475569" }}>
            {w.address}
          </p>
          {w.sameDayRules.map((r) => (
            <p key={r.id} style={{ color: "#334155" }}>
              <strong>{r.courierLabel}</strong> {r.prefixText} <strong style={{ color: "#048987" }}>{r.cutoffTime}</strong> {r.suffixText}
            </p>
          ))}
        </div>
        <div className="col-span-5 rounded-lg p-2.5 flex flex-col gap-1" style={card}>
          <p className="font-bold" style={{ color: "#01244D" }}>
            {cs.title}
          </p>
          {cs.schedules.map((s) => (
            <p key={s.id} className="flex justify-between gap-1">
              <span style={{ color: "#475569" }}>{s.dayLabel}</span>
              <span className="font-semibold" style={{ color: s.isClosed ? "#DD0E1A" : "#0F172A" }}>
                {s.hoursLabel}
              </span>
            </p>
          ))}
          <p className="font-semibold mt-1" style={{ color: "#0F172A" }}>
            {cs.whatsappDisplay}
          </p>
          <p style={{ color: "#475569" }}>{cs.email}</p>
          <span className="mt-1 text-center px-2 py-1 rounded-md font-bold text-white" style={{ backgroundColor: "#048987" }}>
            {cs.ctaLabel}
          </span>
        </div>
      </div>
      <div className="px-3 pb-3">
        <p className="font-bold text-xs" style={{ color: "#01244D" }}>
          {g.heading}
        </p>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          {[...g.items].sort((a, b) => a.sortOrder - b.sortOrder).map((item) => (
            <div key={item.id} className="rounded-lg p-2 flex gap-2" style={card}>
              <span className="w-6 h-6 rounded-md flex items-center justify-center shrink-0" style={{ backgroundColor: "#EEF5FC", color: "#014EA2" }}>
                <CmsIcon name={item.iconName} className="w-3.5 h-3.5" />
              </span>
              <span className="font-semibold leading-snug" style={{ color: "#0F172A" }}>
                {item.title}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="px-3 py-2" style={{ backgroundColor: "#01244D", color: "#ffffff" }}>
        Footer & WhatsApp: {cs.whatsappDisplay} &bull; {cs.compactHoursSummary}
      </div>
    </div>
  )
}

import type { StoreBadgeConfigItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard, ToggleSwitch } from "../../ui"
import {
  COURIER_PRESETS,
  extractGarageAssetsBase,
  resolveAdminCourierIconUrl,
} from "../../../lib/courier-icons"
import { CmsStatusPill } from "../shared"

interface ShippingPartnersPickerProps {
  items: StoreBadgeConfigItem[]
  assetHintUrls?: Array<string | undefined>
  disabled: boolean
  onChange: (next: StoreBadgeConfigItem[]) => void
}

function normalizeCode(code: string): string {
  return code.trim().toLowerCase()
}

function resequence(items: StoreBadgeConfigItem[]): StoreBadgeConfigItem[] {
  return items.map((item, idx) => ({ ...item, sort_order: idx + 1 }))
}

export function ShippingPartnersPicker({
  items,
  assetHintUrls = [],
  disabled,
  onChange,
}: ShippingPartnersPickerProps) {
  const garageAssetsBase = extractGarageAssetsBase([
    ...items.map((i) => i.icon_url),
    ...assetHintUrls,
  ])
  const byCode = new Map<string, StoreBadgeConfigItem>()
  for (const item of items) {
    byCode.set(normalizeCode(item.code), item)
  }

  const presetCodes = new Set(COURIER_PRESETS.map((p) => p.code))
  const customItems = items.filter((item) => !presetCodes.has(normalizeCode(item.code)))

  const handleTogglePreset = (code: string, label: string, enabled: boolean) => {
    const existing = byCode.get(code)
    if (existing) {
      onChange(
        items.map((x) =>
          normalizeCode(x.code) === code ? { ...x, is_active: enabled } : x
        )
      )
      return
    }
    if (!enabled) return
    const iconUrl = resolveAdminCourierIconUrl(code, garageAssetsBase) ?? undefined
    onChange(
      resequence([
        ...items,
        {
          id: `ship-${code}`,
          code,
          label,
          ...(iconUrl ? { icon_url: iconUrl } : {}),
          is_active: true,
          sort_order: items.length + 1,
        },
      ])
    )
  }

  const handleToggleCustom = (id: string, enabled: boolean) => {
    onChange(items.map((x) => (x.id === id ? { ...x, is_active: enabled } : x)))
  }

  const activeCount = items.filter((x) => x.is_active).length

  return (
      <SectionCard
        number={3}
        title="Mitra Pengiriman Biteship (Footer & Checkout)"
        subtitle={`Aktifkan atau nonaktifkan ${COURIER_PRESETS.length} kurir Biteship dengan sakelar ON/OFF. Kurir aktif (${activeCount}) tampil di Footer sekaligus menjadi pilihan kurir saat checkout.`}
      >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {COURIER_PRESETS.map((preset) => {
          const existing = byCode.get(preset.code)
          const isActive = existing?.is_active === true
          const iconUrl = existing?.icon_url || resolveAdminCourierIconUrl(preset.code, garageAssetsBase)
          return (
            <div
              key={preset.code}
              className="rounded-xl p-3 flex items-center justify-between gap-3 transition-colors"
              style={{
                border: isActive
                  ? "1px solid var(--id-badge-blue-border)"
                  : "1px solid var(--id-border)",
                backgroundColor: isActive ? "var(--id-tint)" : "var(--id-surface-subtle)",
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-12 h-10 rounded-lg bg-white p-1.5 flex items-center justify-center shrink-0"
                  style={{ border: "1px solid var(--id-border)" }}
                >
                  {iconUrl ? (
                    <img
                      src={iconUrl}
                      alt={preset.label}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-[9px] font-extrabold tracking-tight text-[#01244D] uppercase text-center leading-none">
                      {preset.shortBadge}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div
                    className="text-xs font-bold truncate"
                    style={{ color: "var(--id-text)" }}
                  >
                    {existing?.label || preset.label}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span
                      className="text-[10px] font-mono"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {preset.code}
                    </span>
                    <span
                      className="text-[9px] font-semibold px-1.5 py-0.5 rounded"
                      style={{
                        backgroundColor: "var(--id-surface)",
                        border: "1px solid var(--id-border)",
                        color: "var(--id-text-muted)",
                      }}
                    >
                      {preset.type}
                    </span>
                    <CmsStatusPill active={isActive} />
                  </div>
                </div>
              </div>
              <div className="shrink-0">
                <ToggleSwitch
                  label={isActive ? "ON" : "OFF"}
                  checked={isActive}
                  disabled={disabled}
                  onChange={(v) => handleTogglePreset(preset.code, preset.label, v)}
                />
              </div>
            </div>
          )
        })}

        {customItems.map((item) => {
          const iconUrl = item.icon_url || resolveAdminCourierIconUrl(item.code, garageAssetsBase)
          return (
            <div
              key={item.id}
              className="rounded-xl p-3 flex items-center justify-between gap-3 transition-colors"
              style={{
                border: item.is_active
                  ? "1px solid var(--id-badge-blue-border)"
                  : "1px solid var(--id-border)",
                backgroundColor: item.is_active ? "var(--id-tint)" : "var(--id-surface-subtle)",
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-12 h-10 rounded-lg bg-white p-1.5 flex items-center justify-center shrink-0"
                  style={{ border: "1px solid var(--id-border)" }}
                >
                  {iconUrl ? (
                    <img
                      src={iconUrl}
                      alt={item.label}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-slate-600 uppercase">
                      {item.code.slice(0, 4)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div
                    className="text-xs font-bold truncate"
                    style={{ color: "var(--id-text)" }}
                  >
                    {item.label || item.code}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className="text-[10px] font-mono"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {item.code}
                    </span>
                    <CmsStatusPill active={item.is_active} />
                  </div>
                </div>
              </div>
              <div className="shrink-0">
                <ToggleSwitch
                  label={item.is_active ? "ON" : "OFF"}
                  checked={item.is_active}
                  disabled={disabled}
                  onChange={(v) => handleToggleCustom(item.id, v)}
                />
              </div>
            </div>
          )
        })}
      </div>
    </SectionCard>
  )
}

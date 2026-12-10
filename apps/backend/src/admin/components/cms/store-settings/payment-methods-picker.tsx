import type { StoreBadgeConfigItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { navigateAdmin } from "../../../lib/admin-navigation"
import { extractGarageAssetsBase } from "../../../lib/courier-icons"
import {
  PAYMENT_LOGO_PRESETS,
  resolveAdminPaymentIconUrl,
} from "../../../lib/payment-icons"
import { SectionCard, ToggleSwitch } from "../../ui"
import { CmsStatusPill } from "../shared"

interface PaymentMethodsPickerProps {
  items: StoreBadgeConfigItem[]
  assetHintUrls?: Array<string | undefined>
  disabled: boolean
  onChange: (next: StoreBadgeConfigItem[]) => void
}

function normalizeCode(code: string): string {
  return code.trim().toLowerCase().replace(/[\s-]+/g, "_")
}

function resequence(items: StoreBadgeConfigItem[]): StoreBadgeConfigItem[] {
  return items.map((item, idx) => ({ ...item, sort_order: idx + 1 }))
}

export function PaymentMethodsPicker({
  items,
  assetHintUrls = [],
  disabled,
  onChange,
}: PaymentMethodsPickerProps) {
  const garageAssetsBase = extractGarageAssetsBase([
    ...items.map((i) => i.icon_url),
    ...assetHintUrls,
  ])
  const byCode = new Map<string, StoreBadgeConfigItem>()
  for (const item of items) {
    byCode.set(normalizeCode(item.code), item)
  }

  const presetCodes = new Set(PAYMENT_LOGO_PRESETS.map((p) => p.code))
  const customItems = items.filter((item) => !presetCodes.has(normalizeCode(item.code)))

  const handleTogglePreset = (code: string, label: string, enabled: boolean) => {
    const iconUrl = resolveAdminPaymentIconUrl(code, garageAssetsBase) ?? undefined
    const existing = byCode.get(code)
    if (existing) {
      onChange(
        items.map((x) =>
          normalizeCode(x.code) === code
            ? { ...x, is_active: enabled, ...(iconUrl && !x.icon_url ? { icon_url: iconUrl } : {}) }
            : x
        )
      )
      return
    }
    if (!enabled) return
    onChange(
      resequence([
        ...items,
        {
          id: `pay-${code}`,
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

  const activeItems = items.filter((x) => x.is_active)

  return (
    <SectionCard
      number={6}
      title="Logo Metode Pembayaran di Footer"
      subtitle={`Aktifkan logo metode pembayaran dari Garage Storage (${activeItems.length} aktif) untuk ditampilkan di Footer Storefront.`}
      actions={
        <button
          type="button"
          onClick={() => navigateAdmin("/app/settings/payments")}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: "var(--id-tint)",
            color: "var(--id-primary)",
            border: "1px solid var(--id-badge-blue-border)",
          }}
        >
          Buka Metode Pembayaran
        </button>
      }
    >
      {activeItems.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 p-3 rounded-xl mb-3"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
          }}
        >
          <span
            className="text-[11px] font-semibold mr-1"
            style={{ color: "var(--id-text-muted)" }}
          >
            Pratinjau Footer:
          </span>
          {activeItems.map((p) => {
            const logoUrl = p.icon_url || resolveAdminPaymentIconUrl(p.code, garageAssetsBase)
            return logoUrl ? (
              <span
                key={p.id}
                title={p.label}
                className="h-7 w-12 rounded-lg bg-white px-1.5 py-1 flex items-center justify-center shrink-0"
                style={{ border: "1px solid var(--id-border)" }}
              >
                <img
                  src={logoUrl}
                  alt={p.label}
                  className="max-h-full max-w-full object-contain"
                />
              </span>
            ) : (
              <span
                key={p.id}
                className="px-2.5 py-1 rounded-md text-xs font-semibold"
                style={{
                  backgroundColor: "var(--id-surface)",
                  border: "1px solid var(--id-border)",
                  color: "var(--id-text)",
                }}
              >
                {p.label}
              </span>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PAYMENT_LOGO_PRESETS.map((preset) => {
          const existing = byCode.get(preset.code)
          const isActive = existing?.is_active === true
          const iconUrl =
            existing?.icon_url || resolveAdminPaymentIconUrl(preset.code, garageAssetsBase)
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
                      {preset.group}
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
          const iconUrl = item.icon_url || resolveAdminPaymentIconUrl(item.code, garageAssetsBase)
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

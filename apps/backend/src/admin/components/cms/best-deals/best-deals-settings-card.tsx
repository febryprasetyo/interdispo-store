import type { BestDealsConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard, ToggleSwitch } from "../../ui"
import { CmsFieldShell, CmsSelectField, CmsTextField, cmsInputClass, cmsInputStyle } from "../shared"

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000

/** ISO (UTC) -> "YYYY-MM-DDTHH:mm" in WIB for <input type="datetime-local">. */
export function isoToWibInput(iso: string | null): string {
  if (!iso) return ""
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return ""
  return new Date(t + WIB_OFFSET_MS).toISOString().slice(0, 16)
}

/** "YYYY-MM-DDTHH:mm" (WIB) -> ISO UTC string, or null when empty/invalid. */
export function wibInputToIso(value: string): string | null {
  if (!value) return null
  const t = Date.parse(`${value}:00+07:00`)
  return Number.isNaN(t) ? null : new Date(t).toISOString()
}

interface Props {
  value: BestDealsConfig
  disabled: boolean
  onChange: (updater: (cur: BestDealsConfig) => BestDealsConfig) => void
}

export function BestDealsSettingsCard({ value, disabled, onChange }: Props) {
  const set = (patch: Partial<BestDealsConfig>) => onChange((cur) => ({ ...cur, ...patch }))
  const deadlineExpired =
    value.countdownMode === "fixed_deadline" && value.countdownEndAt && Date.parse(value.countdownEndAt) <= Date.now()

  return (
    <SectionCard number={1} title="Pengaturan Bagian" subtitle="Judul, tautan, dan perilaku hitung mundur promo.">
      <div className="flex flex-col gap-3">
        <ToggleSwitch
          label="Tampilkan bagian Promo & Penawaran"
          description="Matikan untuk menyembunyikan seluruh bagian ini dari beranda."
          checked={value.enabled}
          disabled={disabled}
          onChange={(v) => set({ enabled: v })}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsTextField label="Teks Label" value={value.badgeLabel} maxLength={30} disabled={disabled} hint="Tanpa emoji. Ikon petir ditambahkan otomatis." onChange={(v) => set({ badgeLabel: v })} />
          <CmsTextField label="Judul Bagian" value={value.heading} maxLength={80} disabled={disabled} onChange={(v) => set({ heading: v })} />
          <CmsTextField label="Label Tautan" value={value.ctaLabel} maxLength={40} disabled={disabled} onChange={(v) => set({ ctaLabel: v })} />
          <CmsTextField label="Tautan" href mono value={value.ctaHref} disabled={disabled} onChange={(v) => set({ ctaHref: v })} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsSelectField
            label="Mode Hitung Mundur"
            value={value.countdownMode}
            disabled={disabled}
            options={[
              { value: "daily_midnight", label: "Reset setiap tengah malam" },
              { value: "fixed_deadline", label: "Batas waktu tetap (WIB)" },
              { value: "hidden", label: "Sembunyikan timer" },
            ]}
            onChange={(v) => set({ countdownMode: v })}
          />
          {value.countdownMode === "fixed_deadline" ? (
            <CmsFieldShell
              label="Berakhir Pada (WIB)"
              error={!value.countdownEndAt ? "Wajib diisi untuk batas waktu tetap" : null}
              hint={deadlineExpired ? "Batas waktu sudah lewat." : undefined}
            >
              <input
                type="datetime-local"
                value={isoToWibInput(value.countdownEndAt)}
                disabled={disabled}
                onChange={(e) => set({ countdownEndAt: wibInputToIso(e.target.value) })}
                className={cmsInputClass}
                style={cmsInputStyle}
              />
            </CmsFieldShell>
          ) : null}
        </div>
        {value.countdownMode === "fixed_deadline" ? (
          <CmsSelectField
            label="Saat Batas Waktu Berakhir"
            value={value.expiredBehavior}
            disabled={disabled}
            options={[
              { value: "hide_timer", label: "Tetap tampilkan produk, sembunyikan timer" },
              { value: "hide_section", label: "Sembunyikan seluruh bagian" },
            ]}
            onChange={(v) => set({ expiredBehavior: v })}
          />
        ) : null}
      </div>
    </SectionCard>
  )
}

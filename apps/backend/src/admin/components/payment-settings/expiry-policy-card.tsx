import {
  CheckCircleSolid,
  ClockSolid,
  SectionCard,
  ShieldCheck,
  ToggleSwitch,
} from "../ui"
import {
  getProviderModeBadge,
  type PaymentSettingsConfig,
  type ProviderMode,
} from "./types"

export interface ExpiryPolicyCardProps {
  settings: PaymentSettingsConfig
  paymentMode: ProviderMode
  readOnly: boolean
  saving: boolean
  dirty: boolean
  onUpdatePolicy: (
    patch: Partial<
      Pick<
        PaymentSettingsConfig,
        | "qrisExpiryMinutes"
        | "ewalletExpiryMinutes"
        | "vaExpiryMinutes"
        | "autoCancelOnExpiry"
      >
    >
  ) => void
  onSave: () => void
}

function parseMinutes(raw: string, fallback: number): number {
  const parsed = Number.parseInt(raw, 10)
  if (Number.isNaN(parsed) || parsed < 1) {
    return fallback
  }
  return Math.min(parsed, 10080)
}

export function ExpiryPolicyCard({
  settings,
  paymentMode,
  readOnly,
  saving,
  dirty,
  onUpdatePolicy,
  onSave,
}: ExpiryPolicyCardProps) {
  const modeInfo = getProviderModeBadge(paymentMode)

  return (
    <SectionCard
      title="Batas Waktu Pembayaran"
      subtitle="Atur batas waktu pembayaran per grup kanal dan kebijakan pembatalan otomatis."
      className="self-start"
    >
      <div
        className="rounded-lg border p-3.5 flex flex-col gap-2"
        style={{
          backgroundColor: modeInfo.isLive
            ? "var(--id-badge-teal-bg)"
            : "var(--id-tint)",
          borderColor: modeInfo.isLive
            ? "var(--id-badge-teal-border)"
            : "var(--id-badge-blue-border)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--id-text-muted)" }}
          >
            Mode Gateway Aktif
          </span>
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold"
            style={{
              backgroundColor: modeInfo.isLive
                ? "var(--id-teal)"
                : "var(--id-primary)",
              color: "#ffffff",
            }}
          >
            {modeInfo.isLive ? (
              <CheckCircleSolid className="w-3.5 h-3.5" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5" />
            )}
            {modeInfo.label}
          </span>
        </div>
        <p
          className="text-xs leading-relaxed"
          style={{ color: "var(--id-text-muted)" }}
        >
          {modeInfo.description}
        </p>
      </div>

      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="qris-expiry-minutes"
            className="text-xs font-semibold flex items-center gap-1.5"
            style={{ color: "var(--id-heading)" }}
          >
            <ClockSolid className="w-3.5 h-3.5" />
            <span>Kedaluwarsa QRIS (menit)</span>
          </label>
          <input
            id="qris-expiry-minutes"
            type="number"
            min={5}
            max={1440}
            disabled={readOnly || saving}
            value={settings.qrisExpiryMinutes}
            onChange={(e) =>
              onUpdatePolicy({
                qrisExpiryMinutes: parseMinutes(
                  e.target.value,
                  settings.qrisExpiryMinutes
                ),
              })
            }
            className="w-full px-3 py-2 rounded-lg text-xs font-medium border disabled:opacity-60"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          />
          <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
            Rekomendasi: 15 menit untuk transaksi QRIS instan.
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="ewallet-expiry-minutes"
            className="text-xs font-semibold flex items-center gap-1.5"
            style={{ color: "var(--id-heading)" }}
          >
            <ClockSolid className="w-3.5 h-3.5" />
            <span>Kedaluwarsa E-Wallet (menit)</span>
          </label>
          <input
            id="ewallet-expiry-minutes"
            type="number"
            min={5}
            max={1440}
            disabled={readOnly || saving}
            value={settings.ewalletExpiryMinutes}
            onChange={(e) =>
              onUpdatePolicy({
                ewalletExpiryMinutes: parseMinutes(
                  e.target.value,
                  settings.ewalletExpiryMinutes
                ),
              })
            }
            className="w-full px-3 py-2 rounded-lg text-xs font-medium border disabled:opacity-60"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          />
          <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
            Berlaku untuk GoPay dan ShopeePay (rekomendasi: 15 menit).
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="va-expiry-minutes"
            className="text-xs font-semibold flex items-center gap-1.5"
            style={{ color: "var(--id-heading)" }}
          >
            <ClockSolid className="w-3.5 h-3.5" />
            <span>Kedaluwarsa Virtual Account (menit)</span>
          </label>
          <input
            id="va-expiry-minutes"
            type="number"
            min={15}
            max={10080}
            disabled={readOnly || saving}
            value={settings.vaExpiryMinutes}
            onChange={(e) =>
              onUpdatePolicy({
                vaExpiryMinutes: parseMinutes(
                  e.target.value,
                  settings.vaExpiryMinutes
                ),
              })
            }
            className="w-full px-3 py-2 rounded-lg text-xs font-medium border disabled:opacity-60"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          />
          <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
            Bawaan 120 menit (2 jam), cocok untuk transfer VA rumah sakit &amp; klinik.
          </span>
        </div>
      </div>

      <ToggleSwitch
        checked={settings.autoCancelOnExpiry}
        onChange={(next) => onUpdatePolicy({ autoCancelOnExpiry: next })}
        disabled={readOnly || saving}
        label="Batalkan Otomatis Saat Kedaluwarsa"
        description="Stok yang dipesan otomatis dikembalikan jika pembayaran melewati batas waktu."
      />

      {!readOnly ? (
        <button
          type="button"
          onClick={onSave}
          disabled={saving || !dirty}
          className="w-full py-2.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
          style={{
            backgroundColor: "var(--id-primary)",
            color: "#ffffff",
          }}
        >
          {saving
            ? "Menyimpan Konfigurasi..."
            : dirty
              ? "Simpan Pengaturan Pembayaran"
              : "Semua Perubahan Tersimpan"}
        </button>
      ) : null}
    </SectionCard>
  )
}

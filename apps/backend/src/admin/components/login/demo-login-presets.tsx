import { SpinnerIcon } from "../ui/admin-icons"

export interface DemoLoginPreset {
  label: string
  email: string
  password: string
  badgeColor: string
  subtitle: string
}

export const DEMO_LOGIN_PRESETS: DemoLoginPreset[] = [
  {
    label: "Super Admin",
    email: "admin@interdispo.id",
    password: "Interdispo2026!",
    badgeColor: "#01244D",
    subtitle: "Akses Penuh (17/17 izin)",
  },
  {
    label: "Admin CS & Order",
    email: "cs@interdispo.id",
    password: "Interdispo2026!",
    badgeColor: "#014EA2",
    subtitle: "Dashboard, Pesanan, Retur, Pelanggan",
  },
  {
    label: "Staf Gudang",
    email: "gudang@interdispo.id",
    password: "Interdispo2026!",
    badgeColor: "#048987",
    subtitle: "Pengiriman, Inventaris & Opname",
  },
  {
    label: "Admin CS + Gudang",
    email: "rina.ops@interdispo.id",
    password: "Interdispo2026!",
    badgeColor: "#0F766E",
    subtitle: "Contoh Custom Override (CS + Gudang)",
  },
]

export interface DemoLoginPresetsProps {
  isLoading: boolean
  activeEmail: string | null
  onSelectPreset: (preset: DemoLoginPreset) => void
}

/**
 * Interactive 1-click quick-login demo preset buttons for the Interdispo Admin login card.
 */
export function DemoLoginPresets({
  isLoading,
  activeEmail,
  onSelectPreset,
}: DemoLoginPresetsProps) {
  return (
    <div
      className="rounded-xl border p-3.5"
      style={{
        backgroundColor: "#EEF5FC",
        borderColor: "#DBEAFE",
      }}
    >
      <div className="mb-2.5">
        <p className="text-[12px] font-bold" style={{ color: "#01244D" }}>
          Masuk Cepat Akun Demo (1 Klik)
        </p>
        <p className="mt-0.5 text-[11px] leading-snug" style={{ color: "#475569" }}>
          Pilih contoh akun peran untuk langsung masuk tanpa mengetik kredensial manual.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {DEMO_LOGIN_PRESETS.map((preset) => {
          const isThisLoading = isLoading && activeEmail === preset.email
          return (
            <button
              key={preset.email}
              type="button"
              disabled={isLoading}
              onClick={() => onSelectPreset(preset)}
              data-demo-login-email={preset.email}
              className="group text-left rounded-lg border bg-white px-2.5 py-2 transition-all hover:border-[#014EA2] hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-[#014EA2]/30 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              style={{
                borderColor: isThisLoading ? preset.badgeColor : "#CBD5E1",
              }}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-white"
                  style={{ backgroundColor: preset.badgeColor }}
                >
                  {preset.label}
                </span>
                {isThisLoading ? (
                  <SpinnerIcon className="w-3.5 h-3.5 animate-spin text-[#014EA2] shrink-0" />
                ) : null}
              </div>
              <p
                className="mt-1.5 text-[11px] font-medium leading-snug"
                style={{ color: "#334155" }}
              >
                {isThisLoading ? "Sedang masuk..." : preset.subtitle}
              </p>
              <p
                className="mt-0.5 text-[10px] font-mono truncate"
                style={{ color: "#64748B" }}
              >
                {preset.email}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}

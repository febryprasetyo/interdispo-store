import { useEffect, useState } from "react"
import { SpinnerIcon } from "../ui/admin-icons"

export interface DemoLoginPreset {
  label: string
  email: string
  password: string
  badgeColor: string
  subtitle: string
}

/**
 * Akun demo diambil dari backend (`GET /interdispo/demo-logins`): hanya terisi di lingkungan sandbox,
 * sehingga kredensial tidak pernah tertanam di bundle Admin maupun tampil di production.
 */
export function useDemoLoginPresets(): DemoLoginPreset[] {
  const [presets, setPresets] = useState<DemoLoginPreset[]>([])
  useEffect(() => {
    let cancelled = false
    fetch("/interdispo/demo-logins", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { presets: [] }))
      .then((data: { presets?: DemoLoginPreset[] }) => {
        if (!cancelled) setPresets(Array.isArray(data.presets) ? data.presets : [])
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return presets
}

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
  const presets = useDemoLoginPresets()
  if (presets.length === 0) return null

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
          Masuk Cepat dengan Akun Demo
        </p>
        <p className="mt-0.5 text-[11px] leading-snug" style={{ color: "#475569" }}>
          Pilih akun demo untuk masuk tanpa mengetik email dan kata sandi.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {presets.map((preset) => {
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

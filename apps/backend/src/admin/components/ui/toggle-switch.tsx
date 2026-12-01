import { useId } from "react"

export interface ToggleSwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
  disabled?: boolean
  id?: string
  className?: string
}

/**
 * Accessible toggle switch control styled with `--id-*` clinical tokens.
 */
export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  className = "",
}: ToggleSwitchProps) {
  const generatedId = useId()
  const labelId = id ?? generatedId

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-lg border px-3.5 py-3 ${className}`.trim()}
      style={{
        backgroundColor: "var(--id-surface-subtle)",
        borderColor: "var(--id-border)",
      }}
    >
      <div className="min-w-0">
        <div
          id={labelId}
          className="text-sm font-semibold"
          style={{ color: "var(--id-text)" }}
        >
          {label}
        </div>
        {description ? (
          <div
            className="text-xs mt-0.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            {description}
          </div>
        ) : null}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          backgroundColor: checked ? "var(--id-primary)" : "var(--id-border)",
        }}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  )
}

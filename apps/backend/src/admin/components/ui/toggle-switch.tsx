import { useId } from "react"

export interface ToggleSwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
  disabled?: boolean
  id?: string
  className?: string
  /** Render only the switch; `label` becomes its `aria-label` and `description` is ignored. */
  compact?: boolean
}

/**
 * Accessible toggle switch on Medusa interactive / switch-off tokens.
 */
export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  className = "",
  compact = false,
}: ToggleSwitchProps) {
  const generatedId = useId()
  const labelId = id ?? generatedId

  if (compact) {
    return (
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:shadow-borders-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "bg-ui-bg-interactive" : "bg-ui-bg-switch-off hover:bg-ui-bg-switch-off-hover"
        } ${className}`.trim()}
      >
        <span
          className={`pointer-events-none mt-0.5 inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-0.5"
          }`}
        />
      </button>
    )
  }

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-lg border border-ui-border-base bg-ui-bg-subtle px-3.5 py-3 ${className}`.trim()}
    >
      <div className="min-w-0">
        <div id={labelId} className="text-sm font-semibold text-ui-fg-base">
          {label}
        </div>
        {description ? (
          <div className="mt-0.5 text-xs text-ui-fg-subtle">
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
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:shadow-borders-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "bg-ui-bg-interactive" : "bg-ui-bg-switch-off hover:bg-ui-bg-switch-off-hover"
        }`}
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

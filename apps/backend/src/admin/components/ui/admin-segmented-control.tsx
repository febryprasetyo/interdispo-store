export interface AdminSegmentedOption<T extends string> {
  value: T
  label: string
}

export interface AdminSegmentedControlProps<T extends string> {
  options: AdminSegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Accessible name for the group, e.g. "Periode". */
  label: string
  className?: string
}

/** Small exclusive toggle (period, view mode). Replaces hand-built toggle groups (TDD §3.7). */
export function AdminSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  className = "",
}: AdminSegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`inline-flex items-center gap-0.5 rounded-md border border-ui-border-base bg-ui-bg-component p-0.5 ${className}`.trim()}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`rounded px-2.5 py-1 text-[13px] font-medium transition-colors focus-visible:shadow-borders-focus focus-visible:outline-none ${
              active
                ? "bg-ui-bg-base text-ui-fg-base shadow-borders-base"
                : "text-ui-fg-subtle hover:text-ui-fg-base"
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

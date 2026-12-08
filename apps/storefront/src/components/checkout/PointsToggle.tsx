"use client"

/** Accessible switch row used by the checkout points card. */
export function ToggleRow(props: {
  checked: boolean
  onChange: (next: boolean) => void
  title: string
  subtitle: string
}) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-[#0F172A]">{props.title}</span>
        <span className="block text-xs text-slate-500">{props.subtitle}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={props.checked}
        aria-label={props.title}
        onClick={() => props.onChange(!props.checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#014EA2] ${
          props.checked ? "bg-[#014EA2]" : "bg-slate-300"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            props.checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </label>
  )
}

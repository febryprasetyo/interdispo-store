import type { InputHTMLAttributes } from "react"

export interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
}

/** Labelled text input on Interdispo semantic tokens, shared by the team account modals. */
export function FormField({ label, hint, id, className = "", ...inputProps }: FormFieldProps) {
  const inputId = id ?? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
  return (
    <div className="space-y-1">
      <label
        htmlFor={inputId}
        className="block text-xs font-semibold"
        style={{ color: "var(--id-heading)" }}
      >
        {label}
      </label>
      <input
        id={inputId}
        className={`w-full h-9 px-3 rounded-lg border text-[13px] outline-none ${className}`.trim()}
        style={{
          backgroundColor: "var(--id-surface-subtle)",
          borderColor: "var(--id-border)",
          color: "var(--id-text)",
        }}
        {...inputProps}
      />
      {hint ? (
        <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

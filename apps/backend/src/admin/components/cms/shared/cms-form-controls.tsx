import { cloneElement, isValidElement, useId, useState } from "react"
import type { CSSProperties, ReactElement, ReactNode } from "react"
import { InformationCircle } from "../../ui/admin-icons"
import { isSafeCmsHref } from "./cms-api"
import { charCounter, type CounterTone } from "./cms-field-meta"

export const cmsInputStyle: CSSProperties = {
  backgroundColor: "var(--id-surface)",
  border: "1px solid var(--id-border)",
  color: "var(--id-text)",
}

export const cmsInputClass =
  "w-full rounded-lg px-3 py-1.5 text-[13px] outline-none focus:ring-2 focus:ring-[var(--id-primary)] disabled:opacity-60"

interface FieldShellProps {
  label: string
  hint?: ReactNode
  error?: string | null
  counter?: { text: string; tone: CounterTone } | null
  children: ReactNode
  className?: string
}

const counterColor: Record<CounterTone, string> = {
  muted: "var(--id-text-muted)",
  warning: "var(--id-warning)",
  danger: "var(--id-danger)",
}

/** Focusable hint trigger: the text shows on hover, keyboard focus or tap, and is wired through aria-describedby. */
function CmsFieldHint({ label, hint }: { label: string; hint: ReactNode }) {
  const tipId = useId()
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = hover || focus || pinned
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <button
        type="button"
        aria-label={`Bantuan: ${label}`}
        aria-describedby={tipId}
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault()
          setPinned((cur) => !cur)
        }}
        onFocus={() => setFocus(true)}
        onBlur={() => {
          setFocus(false)
          setPinned(false)
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setHover(false)
            setPinned(false)
            event.currentTarget.blur()
          }
        }}
        className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--id-primary)]"
        style={{ color: "var(--id-text-muted)", backgroundColor: "transparent" }}
      >
        <InformationCircle className="w-3.5 h-3.5" />
      </button>
      <span
        id={tipId}
        role="tooltip"
        hidden={!open}
        className="absolute left-0 top-full z-30 mt-1 w-max max-w-[260px] rounded-lg px-2.5 py-1.5 text-[11px] font-normal leading-snug shadow-lg"
        style={{
          backgroundColor: "var(--id-surface)",
          border: "1px solid var(--id-border)",
          color: "var(--id-text)",
        }}
      >
        {hint}
      </span>
    </span>
  )
}

const NATIVE_CONTROLS = new Set(["input", "select", "textarea"])

/**
 * The wrapper is a div, so the hint button never becomes the label's target.
 * A direct native control child gets the id and the label text binds to it via htmlFor;
 * custom children (icon picker, color dots) keep a plain, unbound label.
 */
export function CmsFieldShell({ label, hint, error, counter, children, className }: FieldShellProps) {
  const autoId = useId()
  const only = isValidElement(children) ? (children as ReactElement<{ id?: string }>) : null
  const isNative = only !== null && typeof only.type === "string" && NATIVE_CONTROLS.has(only.type)
  const controlId = isNative ? (only.props.id ?? autoId) : undefined
  const control = isNative && only.props.id === undefined ? cloneElement(only, { id: autoId }) : children
  const labelClass = "text-[11px] font-semibold"
  return (
    <div className={`flex flex-col gap-1 ${className ?? ""}`}>
      <div className="flex items-center gap-1 min-w-0">
        {controlId ? (
          <label htmlFor={controlId} className={labelClass} style={{ color: "var(--id-text)" }}>
            {label}
          </label>
        ) : (
          <span className={labelClass} style={{ color: "var(--id-text)" }}>
            {label}
          </span>
        )}
        {hint ? <CmsFieldHint label={label} hint={hint} /> : null}
        {counter ? (
          <span className="ml-auto text-[11px] tabular-nums" style={{ color: counterColor[counter.tone] }}>
            {counter.text}
          </span>
        ) : null}
      </div>
      {control}
      {error ? (
        <span className="text-[11px] font-medium" style={{ color: "var(--id-danger)" }}>
          {error}
        </span>
      ) : null}
    </div>
  )
}

interface TextFieldProps {
  label: string
  value: string
  onChange: (next: string) => void
  disabled?: boolean
  placeholder?: string
  maxLength?: number
  hint?: ReactNode
  multiline?: boolean
  rows?: number
  /** Validates the value as a safe href (relative "/" or http/https). */
  href?: boolean
  optional?: boolean
  type?: "text" | "number" | "email" | "datetime-local"
  className?: string
  mono?: boolean
}

export function CmsTextField(props: TextFieldProps) {
  const { label, value, onChange, disabled, placeholder, maxLength, hint, multiline, rows, href, optional } = props
  const hrefError =
    href && !(optional && value.trim() === "") && !isSafeCmsHref(value)
      ? "Gunakan tautan diawali '/' atau https://"
      : null
  const counter = charCounter(value.length, maxLength)
  const common = {
    value,
    disabled,
    placeholder,
    maxLength,
    className: `${cmsInputClass} ${props.mono ? "font-mono" : ""}`,
    style: cmsInputStyle,
  }
  return (
    <CmsFieldShell
      label={label}
      error={hrefError}
      hint={hint}
      counter={counter}
      className={props.className}
    >
      {multiline ? (
        <textarea {...common} rows={rows ?? 3} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} type={props.type ?? "text"} onChange={(e) => onChange(e.target.value)} />
      )}
    </CmsFieldShell>
  )
}

interface SelectFieldProps<T extends string> {
  label: string
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (next: T) => void
  disabled?: boolean
  hint?: ReactNode
  className?: string
}

export function CmsSelectField<T extends string>(props: SelectFieldProps<T>) {
  return (
    <CmsFieldShell label={props.label} hint={props.hint} className={props.className}>
      <select
        value={props.value}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.value as T)}
        className={cmsInputClass}
        style={cmsInputStyle}
      >
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </CmsFieldShell>
  )
}

interface ColorFieldProps {
  label: string
  value: string
  presets: Array<{ value: string; label: string }>
  onChange: (next: string) => void
  disabled?: boolean
}

export function CmsColorField({ label, value, presets, onChange, disabled }: ColorFieldProps) {
  const valid = /^#[0-9a-fA-F]{6}$/.test(value)
  return (
    <CmsFieldShell label={label} error={valid ? null : "Format hex 6 digit, contoh #014EA2"}>
      <div className="flex flex-wrap items-center gap-1.5">
        {presets.map((p) => {
          const selected = value.toLowerCase() === p.value.toLowerCase()
          return (
            <button
              key={p.value}
              type="button"
              title={p.label}
              aria-label={p.label}
              aria-pressed={selected}
              disabled={disabled}
              onClick={(e) => {
                e.preventDefault()
                onChange(p.value)
              }}
              className="w-[18px] h-[18px] rounded-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                background: p.value,
                border: "1px solid var(--id-border)",
                boxShadow: selected ? "0 0 0 2px var(--id-surface), 0 0 0 4px var(--id-primary)" : "none",
              }}
            />
          )
        })}
        <input
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={`${cmsInputClass} font-mono !w-24 !py-1`}
          style={cmsInputStyle}
        />
      </div>
    </CmsFieldShell>
  )
}

/** Moves an item and rewrites `sortOrder` to match the new position. */
export function moveItem<T extends { sortOrder: number }>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items
  const next = [...items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next.map((item, i) => ({ ...item, sortOrder: i + 1 }))
}

export function resequence<T extends { sortOrder: number }>(items: T[]): T[] {
  return items.map((item, i) => ({ ...item, sortOrder: i + 1 }))
}

export function sortBySortOrder<T extends { sortOrder: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder)
}

export function CmsStatusPill({ active, activeLabel = "Aktif", inactiveLabel = "Nonaktif" }: {
  active: boolean
  activeLabel?: string
  inactiveLabel?: string
}) {
  return (
    <span
      className="px-2 py-0.5 rounded-full text-[10px] font-bold"
      style={
        active
          ? { backgroundColor: "var(--id-badge-teal-bg)", color: "var(--id-teal)", border: "1px solid var(--id-badge-teal-border)" }
          : { backgroundColor: "var(--id-surface)", color: "var(--id-text-muted)", border: "1px solid var(--id-border)" }
      }
    >
      {active ? activeLabel : inactiveLabel}
    </span>
  )
}

export function CmsAddButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full py-2.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
      style={{ border: "1px dashed var(--id-primary)", color: "var(--id-primary)", backgroundColor: "var(--id-tint)" }}
    >
      + {label}
    </button>
  )
}

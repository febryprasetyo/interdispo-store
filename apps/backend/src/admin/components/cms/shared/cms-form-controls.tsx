import type { CSSProperties, ReactNode } from "react"
import { TrashIcon } from "../../ui"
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

export function CmsFieldShell({ label, hint, error, counter, children, className }: FieldShellProps) {
  const hintText = typeof hint === "string" ? hint : undefined
  return (
    <label className={`flex flex-col gap-1 ${className ?? ""}`}>
      <span className="flex items-center gap-1 min-w-0">
        <span className="text-[11px] font-semibold" style={{ color: "var(--id-text)" }}>
          {label}
        </span>
        {hint ? (
          <span title={hintText} className="inline-flex" style={{ color: "var(--id-text-muted)" }}>
            <InformationCircle className="w-3.5 h-3.5" />
            <span className="sr-only">{hint}</span>
          </span>
        ) : null}
        {counter ? (
          <span className="ml-auto text-[11px] tabular-nums" style={{ color: counterColor[counter.tone] }}>
            {counter.text}
          </span>
        ) : null}
      </span>
      {children}
      {error ? (
        <span className="text-[11px] font-medium" style={{ color: "var(--id-danger)" }}>
          {error}
        </span>
      ) : null}
    </label>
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

interface ItemToolbarProps {
  index: number
  total: number
  disabled?: boolean
  onMove: (from: number, to: number) => void
  onRemove?: () => void
  children?: ReactNode
}

const toolbarBtn =
  "px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"

/** Up/down reorder + delete controls shared by every list editor. */
export function CmsItemToolbar({ index, total, disabled, onMove, onRemove, children }: ItemToolbarProps) {
  const btnStyle: CSSProperties = { ...cmsInputStyle, backgroundColor: "var(--id-surface-subtle)" }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {children}
      <button type="button" className={toolbarBtn} style={btnStyle} disabled={disabled || index === 0} onClick={() => onMove(index, index - 1)}>
        Naik
      </button>
      <button
        type="button"
        className={toolbarBtn}
        style={btnStyle}
        disabled={disabled || index === total - 1}
        onClick={() => onMove(index, index + 1)}
      >
        Turun
      </button>
      {onRemove ? (
        <button
          type="button"
          className={`${toolbarBtn} inline-flex items-center gap-1`}
          style={{ ...btnStyle, color: "#ef4444" }}
          disabled={disabled}
          onClick={onRemove}
        >
          <TrashIcon className="w-3.5 h-3.5" />
          Hapus
        </button>
      ) : null}
    </div>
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

export function CmsItemCard({ title, badge, children }: { title: string; badge?: ReactNode; children: ReactNode }) {
  return (
    <div
      className="rounded-xl p-4 flex flex-col gap-3"
      style={{ border: "1px solid var(--id-border)", backgroundColor: "var(--id-surface-subtle)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold truncate" style={{ color: "var(--id-text)" }}>
            {title}
          </span>
          {badge}
        </div>
      </div>
      {children}
    </div>
  )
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

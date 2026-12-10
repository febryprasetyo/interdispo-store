import { useEffect, useId, useState } from "react"
import type { MouseEvent, ReactNode } from "react"
import { AdminActionMenu } from "../../ui/admin-action-menu"
import { ChevronDownMini, ChevronUpMini, Trash } from "../../ui/admin-icons"
import { ToggleSwitch } from "../../ui/toggle-switch"
import { CmsStatusPill } from "./cms-form-controls"
import { expandedAfterAdd, expandedAfterRemove, moveBounds, toggleExpanded } from "./cms-list-state"
import type { ExpandedKey } from "./cms-list-state"

export interface CmsListRowSummary {
  title: string
  subtitle?: string
  leading?: ReactNode // CmsIcon / thumbnail 28px
  /** With `onToggleActive` the row shows a switch; without it, a read-only Aktif/Nonaktif pill. */
  active?: boolean
}

export interface CmsListEditorProps<T> {
  title?: string
  items: T[]
  /** Must be stable across edits (id or client uuid), never derived from editable fields; otherwise rows remount and collapse on each keystroke. */
  getKey: (item: T) => string
  summarize: (item: T, index: number) => CmsListRowSummary
  renderEditor: (item: T, index: number) => ReactNode
  onMove?: (from: number, to: number) => void
  onRemove?: (index: number) => void
  onToggleActive?: (index: number, next: boolean) => void
  onAdd?: () => T // returns the new item so it can be expanded
  /** Called with the row position when a row opens (toggle or add), never when it closes. */
  onExpand?: (index: number) => void
  addLabel?: string
  maxItems?: number
  /**
   * Row positions (not keys) marked invalid. Callers must pass the result of `itemIndexesWithIssues`,
   * which is stable per save attempt: every failed save re-opens the first flagged row.
   * Positions come from the submitted draft, so markers are hidden after a move or remove until the next save.
   */
  errorIndexes?: number[]
  /** Key of a row to expand when it changes (for items added outside `onAdd`, e.g. chips); calls `onExpand`. */
  openKey?: string | null
  disabled?: boolean
  emptyText?: string
}

const iconBtnClass =
  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--id-text-muted)] hover:bg-[var(--id-surface-muted)] hover:text-[var(--id-heading)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"

const stop = (event: MouseEvent) => event.stopPropagation()

/**
 * Compact accordion list for CMS items: one ~52 px summary row per item, only one editor open at a time.
 * Closed editors stay mounted behind the `hidden` attribute so drafts and input state survive.
 */
export function CmsListEditor<T>({
  title,
  items,
  getKey,
  summarize,
  renderEditor,
  onMove,
  onRemove,
  onToggleActive,
  onAdd,
  onExpand,
  addLabel = "Tambah item",
  maxItems,
  errorIndexes,
  openKey,
  disabled = false,
  emptyText = "Belum ada item.",
}: CmsListEditorProps<T>) {
  const baseId = useId()
  const [expanded, setExpanded] = useState<ExpandedKey>(null)
  const [errorsStale, setErrorsStale] = useState(false)
  const errorSet = new Set(errorsStale ? [] : (errorIndexes ?? []))
  const reachedMax = maxItems !== undefined && items.length >= maxItems

  // New errorIndexes identity = new save attempt: markers are fresh again and the first flagged row reopens.
  useEffect(() => {
    setErrorsStale(false)
    const idx = errorIndexes?.[0] ?? -1
    if (items[idx] === undefined) return
    setExpanded(getKey(items[idx]))
    onExpand?.(idx)
  }, [errorIndexes])

  useEffect(() => {
    if (!openKey) return
    const idx = items.findIndex((item) => getKey(item) === openKey)
    if (idx < 0) return
    setExpanded(openKey)
    onExpand?.(idx)
  }, [openKey])

  const toggleRow = (index: number, key: string) => {
    if (expanded !== key) onExpand?.(index)
    setExpanded(toggleExpanded(expanded, key))
  }

  const handleAdd = () => {
    if (!onAdd || disabled || reachedMax) return
    setExpanded(expandedAfterAdd(getKey(onAdd())))
    onExpand?.(items.length)
  }

  const handleMove = (from: number, to: number) => {
    setErrorsStale(true)
    onMove?.(from, to)
  }

  const handleRemove = (index: number, key: string) => {
    if (!onRemove || disabled) return
    setExpanded((cur) => expandedAfterRemove(cur, key))
    setErrorsStale(true)
    onRemove(index)
  }

  return (
    <div className="space-y-2">
      {title ? (
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--id-heading)]">{title}</h3>
          <span className="text-xs text-[var(--id-text-muted)]">
            {maxItems !== undefined ? `${items.length}/${maxItems}` : `${items.length} item`}
          </span>
        </div>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--id-border)] px-3 py-4 text-center text-xs text-[var(--id-text-muted)]">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--id-border)] rounded-lg border border-[var(--id-border)] bg-[var(--id-surface)]">
          {items.map((item, index) => {
            const key = getKey(item)
            const summary = summarize(item, index)
            const isOpen = expanded === key
            const hasError = errorSet.has(index)
            const bounds = moveBounds(index, items.length)
            const bodyId = `${baseId}-body-${index}`
            const rowTitle = summary.title.trim() || "Tanpa judul"
            const subtitle = summary.subtitle?.trim()
            const showSwitch = summary.active !== undefined && onToggleActive !== undefined
            const showPill = summary.active !== undefined && !onToggleActive

            return (
              <li
                key={key}
                aria-invalid={hasError || undefined}
                className={`border-l-2 first:rounded-t-lg last:rounded-b-lg ${hasError ? "border-l-[var(--id-danger)]" : "border-l-transparent"} ${
                  isOpen ? "bg-[var(--id-surface-subtle)]" : ""
                }`}
              >
                <div className="flex min-h-[52px] items-center gap-2 px-3 py-1.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={bodyId}
                    onClick={() => toggleRow(index, key)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left focus-visible:outline-none focus-visible:shadow-borders-focus rounded-md"
                  >
                    {summary.leading ? (
                      <span className="flex h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-md">
                        {summary.leading}
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate text-sm font-semibold ${
                          summary.title.trim() ? "text-[var(--id-heading)]" : "text-[var(--id-text-muted)] italic"
                        }`}
                      >
                        {rowTitle}
                      </span>
                      {subtitle ? (
                        <span className="block truncate text-xs text-[var(--id-text-muted)]">{subtitle}</span>
                      ) : null}
                    </span>
                  </button>

                  {showPill ? <CmsStatusPill active={Boolean(summary.active)} /> : null}

                  {showSwitch ? (
                    <span className="inline-flex" onClick={stop}>
                      <ToggleSwitch
                        compact
                        checked={Boolean(summary.active)}
                        label={`Tampilkan ${rowTitle}`}
                        disabled={disabled}
                        onChange={(next) => onToggleActive?.(index, next)}
                      />
                    </span>
                  ) : null}

                  {onMove ? (
                    <>
                      <button
                        type="button"
                        aria-label="Pindah ke atas"
                        className={iconBtnClass}
                        disabled={disabled || !bounds.up}
                        onClick={(event) => {
                          stop(event)
                          handleMove(index, index - 1)
                        }}
                      >
                        <ChevronUpMini className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Pindah ke bawah"
                        className={iconBtnClass}
                        disabled={disabled || !bounds.down}
                        onClick={(event) => {
                          stop(event)
                          handleMove(index, index + 1)
                        }}
                      >
                        <ChevronDownMini className="h-4 w-4" />
                      </button>
                    </>
                  ) : null}

                  {onRemove ? (
                    <span className="inline-flex" onClick={stop}>
                      <AdminActionMenu
                        ariaLabel={`Menu aksi ${rowTitle}`}
                        disabled={disabled}
                        groups={[
                          {
                            actions: [
                              {
                                label: "Hapus",
                                danger: true,
                                disabled,
                                icon: <Trash className="h-4 w-4" />,
                                onClick: () => handleRemove(index, key),
                              },
                            ],
                          },
                        ]}
                      />
                    </span>
                  ) : null}

                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => toggleRow(index, key)}
                    className={iconBtnClass}
                  >
                    <ChevronDownMini className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                </div>

                <div id={bodyId} hidden={!isOpen} className="border-t border-[var(--id-border)] px-3 py-3">
                  {renderEditor(item, index)}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {onAdd ? (
        <button
          type="button"
          onClick={handleAdd}
          disabled={disabled || reachedMax}
          className="w-full cursor-pointer rounded-lg border border-dashed border-[var(--id-primary)] bg-[var(--id-tint)] py-2 text-xs font-semibold text-[var(--id-primary)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {reachedMax ? `Maks. ${maxItems} item` : `+ ${addLabel}`}
        </button>
      ) : null}
    </div>
  )
}

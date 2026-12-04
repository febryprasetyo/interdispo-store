import { Checkbox, Table } from "@medusajs/ui"
import type { ReactNode } from "react"
import { pageSelectionState, tableSelectionReducer } from "../../lib/table-selection"
import { AdminEmptyState } from "./admin-empty-state"
import { AdminSkeleton } from "./admin-skeleton"

export interface AdminDataColumn<Row> {
  key: string
  header: string
  align?: "left" | "right"
  /** Column width in px. */
  width?: number
  /** SKU, lot, resi, AKD/AKL: Roboto Mono 13px. */
  mono?: boolean
  render?: (row: Row) => ReactNode
}

export interface AdminDataTableProps<Row> {
  columns: AdminDataColumn<Row>[]
  rows: Row[]
  getRowId: (row: Row) => string
  selectable?: boolean
  selectedIds?: string[]
  onSelectionChange?: (ids: string[]) => void
  onRowClick?: (row: Row) => void
  loading?: boolean
  /** Rendered when `rows` is empty and not loading. */
  empty?: ReactNode
  /** Pagination or summary row under the table. */
  footer?: ReactNode
  /** Skeleton rows while loading (defaults to 5). */
  loadingRows?: number
}

function cellValue<Row>(row: Row, column: AdminDataColumn<Row>): ReactNode {
  if (column.render) return column.render(row)
  const value = (row as Record<string, unknown>)[column.key]
  return value === null || value === undefined ? "-" : String(value)
}

/**
 * Data table on Medusa's `Table`: 44px rows, `--bg-component` sentence-case header,
 * selected rows on `--bg-highlight` (TDD §3.6). Selection is id-based and survives paging.
 */
export function AdminDataTable<Row>({
  columns,
  rows,
  getRowId,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  onRowClick,
  loading = false,
  empty,
  footer,
  loadingRows = 5,
}: AdminDataTableProps<Row>) {
  const pageIds = rows.map(getRowId)
  const headerState = pageSelectionState(selectedIds, pageIds)
  const selected = new Set(selectedIds)
  const colSpan = columns.length + (selectable ? 1 : 0)
  const alignClass = (c: AdminDataColumn<Row>) => (c.align === "right" ? "text-right" : "text-left")

  const update = (ids: string[]) => onSelectionChange?.(ids)

  return (
    <div className="w-full overflow-x-auto">
      <Table>
        <Table.Header className="bg-ui-bg-component">
          <Table.Row>
            {selectable ? (
              <Table.HeaderCell className="w-10">
                <Checkbox
                  aria-label="Pilih semua baris di halaman ini"
                  checked={headerState === "all" ? true : headerState === "some" ? "indeterminate" : false}
                  onCheckedChange={() => update(tableSelectionReducer(selectedIds, { type: "togglePage", ids: pageIds }))}
                />
              </Table.HeaderCell>
            ) : null}
            {columns.map((c) => (
              <Table.HeaderCell
                key={c.key}
                className={`text-xs font-medium text-ui-fg-subtle ${alignClass(c)}`}
                style={c.width ? { width: c.width } : undefined}
              >
                {c.header}
              </Table.HeaderCell>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {loading
            ? Array.from({ length: loadingRows }, (_, i) => (
                <Table.Row key={`skeleton-${i}`} className="h-11">
                  {/* Medusa's Table.Cell is typed without colSpan; a native cell keeps the span. */}
                  <td colSpan={colSpan} className="px-6 py-3">
                    <AdminSkeleton />
                  </td>
                </Table.Row>
              ))
            : rows.map((row) => {
                const id = getRowId(row)
                const isSelected = selected.has(id)
                return (
                  <Table.Row
                    key={id}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`h-11 ${isSelected ? "bg-ui-bg-highlight hover:bg-ui-bg-highlight-hover" : ""} ${
                      onRowClick ? "cursor-pointer" : ""
                    }`}
                  >
                    {selectable ? (
                      <Table.Cell className="w-10" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          aria-label="Pilih baris"
                          checked={isSelected}
                          onCheckedChange={() => update(tableSelectionReducer(selectedIds, { type: "toggle", id }))}
                        />
                      </Table.Cell>
                    ) : null}
                    {columns.map((c) => (
                      <Table.Cell
                        key={c.key}
                        className={`text-sm ${alignClass(c)} ${c.mono ? "font-mono text-[13px]" : ""} ${
                          c.align === "right" ? "tabular-nums" : ""
                        }`}
                      >
                        {cellValue(row, c)}
                      </Table.Cell>
                    ))}
                  </Table.Row>
                )
              })}
          {!loading && rows.length === 0 ? (
            <Table.Row>
              <td colSpan={colSpan}>
                {empty ?? <AdminEmptyState title="Belum ada data" description="Data akan muncul di sini setelah tersedia." />}
              </td>
            </Table.Row>
          ) : null}
        </Table.Body>
      </Table>
      {footer ? <div className="border-t border-ui-border-base px-5 py-3">{footer}</div> : null}
    </div>
  )
}

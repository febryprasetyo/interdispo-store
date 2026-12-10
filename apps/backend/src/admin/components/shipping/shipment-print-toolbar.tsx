import { Button } from "@medusajs/ui"
import {
  AdminSegmentedControl,
  type AdminSegmentedOption,
  AdminStatusBadge,
  CubeSolid,
  TruckFast,
} from "../ui"

export type PrintFilterType = "all" | "unprinted" | "printed"

export interface ShipmentPrintToolbarProps {
  totalCount: number
  unprintedCount: number
  printedCount: number
  printFilter: PrintFilterType
  onPrintFilterChange: (filter: PrintFilterType) => void
  selectedCount: number
  selectedPrintCount: number
  selectedDispatchCount: number
  unprintedIds: string[]
  awaitingIds: string[]
  onSelectIds: (ids: string[]) => void
  paperSize: "thermal" | "a4"
  onPaperSizeChange: (size: "thermal" | "a4") => void
  batchPrinting: boolean
  batchDispatching: boolean
  canDispatchPickup: boolean
  onTriggerBatchPrint: () => void
  onTriggerBatchDispatch: () => void
}

/**
 * Secondary toolbar inside AdminPanel: print status segmented filter on the left
 * and bulk dispatch / label printing controls on the right.
 */
export function ShipmentPrintToolbar({
  totalCount,
  unprintedCount,
  printedCount,
  printFilter,
  onPrintFilterChange,
  selectedCount,
  selectedPrintCount,
  selectedDispatchCount,
  unprintedIds,
  awaitingIds,
  onSelectIds,
  paperSize,
  onPaperSizeChange,
  batchPrinting,
  batchDispatching,
  canDispatchPickup,
  onTriggerBatchPrint,
  onTriggerBatchDispatch,
}: ShipmentPrintToolbarProps) {
  const printFilterOptions: AdminSegmentedOption<PrintFilterType>[] = [
    { value: "all", label: `Semua (${totalCount})` },
    { value: "unprinted", label: `Belum Cetak (${unprintedCount})` },
    { value: "printed", label: `Sudah Cetak (${printedCount})` },
  ]

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2.5 border-b border-ui-border-base px-5 py-2.5"
      style={{ backgroundColor: "var(--id-surface-subtle)" }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className="text-xs font-medium"
          style={{ color: "var(--id-text-muted)" }}
        >
          Status Cetak:
        </span>
        <AdminSegmentedControl
          label="Filter status cetak label"
          options={printFilterOptions}
          value={printFilter}
          onChange={onPrintFilterChange}
        />
        {selectedCount > 0 ? (
          <div className="inline-flex items-center gap-1.5">
            <AdminStatusBadge tone="info" label={`${selectedCount} dipilih`} />
            <Button
              type="button"
              variant="transparent"
              size="small"
              onClick={() => onSelectIds([])}
            >
              Batal
            </Button>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {awaitingIds.length > 0 ? (
          <Button
            type="button"
            variant="secondary"
            size="small"
            onClick={() => onSelectIds(awaitingIds)}
          >
            Pilih Perlu Resi ({awaitingIds.length})
          </Button>
        ) : null}

        {unprintedIds.length > 0 ? (
          <Button
            type="button"
            variant="secondary"
            size="small"
            onClick={() => onSelectIds(unprintedIds)}
          >
            Pilih Belum Cetak ({unprintedIds.length})
          </Button>
        ) : null}

        <select
          value={paperSize}
          onChange={(e) => onPaperSizeChange(e.target.value as "thermal" | "a4")}
          aria-label="Ukuran Kertas Cetak Massal"
          className="h-7 rounded-md border px-2.5 text-xs font-medium outline-none"
          style={{
            backgroundColor: "var(--id-bg-surface)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          <option value="thermal">Thermal 100×150 mm</option>
          <option value="a4">Kertas A4</option>
        </select>

        <span
          title={
            !canDispatchPickup
              ? "Perlu izin “Minta Pickup Kurir & Cetak Label Massal”"
              : undefined
          }
        >
          <Button
            type="button"
            variant="secondary"
            size="small"
            disabled={!canDispatchPickup || selectedDispatchCount === 0 || batchDispatching}
            onClick={onTriggerBatchDispatch}
          >
            <TruckFast className="w-3.5 h-3.5" />
            {batchDispatching
              ? "Membuat Resi..."
              : `Buat Resi & Pickup Massal (${selectedDispatchCount})`}
          </Button>
        </span>

        <Button
          type="button"
          variant="primary"
          size="small"
          disabled={selectedPrintCount === 0 || batchPrinting}
          onClick={onTriggerBatchPrint}
        >
          <CubeSolid className="w-3.5 h-3.5" />
          {batchPrinting
            ? "Menyiapkan Label..."
            : `Cetak Label Massal (${selectedPrintCount})`}
        </Button>
      </div>
    </div>
  )
}

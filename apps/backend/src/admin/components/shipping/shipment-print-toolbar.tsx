export type PrintFilterType = "all" | "unprinted" | "printed"

interface ShipmentPrintToolbarProps {
  totalCount: number
  unprintedCount: number
  printedCount: number
  printFilter: PrintFilterType
  onPrintFilterChange: (filter: PrintFilterType) => void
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
 * Filter pills and bulk actions toolbar (Request Pickup + Cetak Resi) for Admin Shipping table.
 */
export function ShipmentPrintToolbar({
  totalCount,
  unprintedCount,
  printedCount,
  printFilter,
  onPrintFilterChange,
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
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: "all" as const, label: "Semua Status Cetak", count: totalCount },
          { id: "unprinted" as const, label: "Belum Dicetak", count: unprintedCount },
          { id: "printed" as const, label: "Sudah Dicetak", count: printedCount },
        ].map((pf) => {
          const active = printFilter === pf.id
          return (
            <button
              key={pf.id}
              type="button"
              onClick={() => onPrintFilterChange(pf.id)}
              className="px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: active ? "var(--id-badge-teal-bg)" : "var(--id-surface-subtle)",
                border: `1px solid ${active ? "var(--id-badge-teal-border)" : "var(--id-border)"}`,
                color: active ? "var(--id-teal)" : "var(--id-text-muted)",
              }}
            >
              {pf.label} ({pf.count})
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {awaitingIds.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectIds(awaitingIds)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            Pilih Perlu Resi ({awaitingIds.length})
          </button>
        )}

        <button
          type="button"
          disabled={!canDispatchPickup || selectedDispatchCount === 0 || batchDispatching}
          onClick={onTriggerBatchDispatch}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor: "var(--id-teal)",
            color: "#ffffff",
          }}
        >
          {batchDispatching
            ? "Membuat Resi..."
            : `Minta Pickup (${selectedDispatchCount})`}
        </button>

        {unprintedIds.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectIds(unprintedIds)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            Pilih Belum Dicetak ({unprintedIds.length})
          </button>
        )}

        <select
          value={paperSize}
          onChange={(e) => onPaperSizeChange(e.target.value as "thermal" | "a4")}
          aria-label="Ukuran Kertas Cetak Massal"
          className="rounded-lg border px-2.5 py-1.5 text-xs font-medium"
          style={{
            backgroundColor: "var(--id-bg-surface)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          <option value="thermal">Thermal 100×150 mm</option>
          <option value="a4">A4</option>
        </select>

        <button
          type="button"
          disabled={selectedPrintCount === 0 || batchPrinting}
          onClick={onTriggerBatchPrint}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor: "var(--id-primary)",
            color: "#ffffff",
          }}
        >
          {batchPrinting
            ? "Menyiapkan Resi..."
            : `Cetak Resi (${selectedPrintCount})`}
        </button>
      </div>
    </div>
  )
}

import { Table } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import type { ProviderMode } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import {
  AdminDataTable,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  type AdminSegmentedOption,
} from "../ui"
import {
  type PrintFilterType,
  ShipmentPrintToolbar,
} from "./shipment-print-toolbar"
import { buildShipmentColumns } from "./shipment-table-columns"
import {
  type AdminShippingCounts,
  type AdminShippingItem,
  type AdminShippingStatusFilter,
  canCreateShipment,
} from "./types"

type ShippingStatusTab = AdminShippingStatusFilter | "failed_returned"

const FAILED_RETURNED_STATUSES = new Set([
  "returned",
  "cancelled",
  "rejected",
  "courier_not_found",
  "disposed",
  "failed",
])

const PAGE_SIZE = 20

export interface ShipmentTableProps {
  shipments: AdminShippingItem[]
  counts: AdminShippingCounts
  shippingMode: ProviderMode
  loading: boolean
  statusFilter: AdminShippingStatusFilter
  onStatusFilterChange: (status: AdminShippingStatusFilter) => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  copiedId: string | null
  creatingOrderId: string | null
  simulatingId: string | null
  onCopyWaybill: (shipment: AdminShippingItem) => void
  onCreateShipment: (shipment: AdminShippingItem) => void
  onSimulateStep: (shipment: AdminShippingItem) => void
  onSelectShipment: (shipmentId: string) => void
  onPrintLabel: (orderId: string) => void
  onBatchPrint: (orderIds: string[], paperSize: "thermal" | "a4") => Promise<void>
  onBatchCreateShipment: (orderIds: string[]) => Promise<void>
  batchPrinting?: boolean
  batchDispatching?: boolean
  canDispatchPickup: boolean
}

/**
 * UI Kit v2 shipping table with status segmented control, search, print-status & bulk-action
 * secondary toolbar, selectable AdminDataTable, and pagination.
 */
export function ShipmentTable({
  shipments,
  counts,
  shippingMode,
  loading,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  copiedId,
  creatingOrderId,
  simulatingId,
  onCopyWaybill,
  onCreateShipment,
  onSimulateStep,
  onSelectShipment,
  onPrintLabel,
  onBatchPrint,
  onBatchCreateShipment,
  batchPrinting = false,
  batchDispatching = false,
  canDispatchPickup,
}: ShipmentTableProps) {
  const [failedReturnOnly, setFailedReturnOnly] = useState(false)
  const [printFilter, setPrintFilter] = useState<PrintFilterType>("all")
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [paperSize, setPaperSize] = useState<"thermal" | "a4">("thermal")
  const [pageIndex, setPageIndex] = useState(0)

  const activeTab: ShippingStatusTab = failedReturnOnly
    ? "failed_returned"
    : statusFilter

  const handleTabChange = (nextTab: ShippingStatusTab) => {
    setPageIndex(0)
    if (nextTab === "failed_returned") {
      setFailedReturnOnly(true)
      if (statusFilter !== "all") {
        onStatusFilterChange("all")
      }
      return
    }
    setFailedReturnOnly(false)
    onStatusFilterChange(nextTab)
  }

  const failedReturnedCount = Math.max(
    0,
    counts.all -
      (counts.awaiting_shipment +
        counts.confirmed +
        counts.in_transit +
        counts.delivered)
  )

  const statusTabOptions: AdminSegmentedOption<ShippingStatusTab>[] = useMemo(
    () => [
      { value: "all", label: `Semua (${counts.all})` },
      { value: "awaiting_shipment", label: `Perlu Resi (${counts.awaiting_shipment})` },
      { value: "confirmed", label: `Menunggu Pickup (${counts.confirmed})` },
      { value: "in_transit", label: `Dalam Pengiriman (${counts.in_transit})` },
      { value: "delivered", label: `Terkirim (${counts.delivered})` },
      { value: "failed_returned", label: `Gagal / Retur (${failedReturnedCount})` },
    ],
    [counts, failedReturnedCount]
  )

  const statusFilteredShipments = useMemo(() => {
    if (!failedReturnOnly) return shipments
    return shipments.filter((s) => FAILED_RETURNED_STATUSES.has(s.status))
  }, [shipments, failedReturnOnly])

  const visibleShipments = useMemo(() => {
    if (printFilter === "unprinted") {
      return statusFilteredShipments.filter(
        (s) => Boolean(s.waybill_id) && !s.label_printed_at
      )
    }
    if (printFilter === "printed") {
      return statusFilteredShipments.filter((s) => Boolean(s.label_printed_at))
    }
    return statusFilteredShipments
  }, [statusFilteredShipments, printFilter])

  useEffect(() => {
    setPageIndex(0)
  }, [searchQuery, printFilter, statusFilter, failedReturnOnly])

  const total = visibleShipments.length
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const safePageIndex = Math.min(pageIndex, pageCount - 1)
  const paginatedShipments = useMemo(() => {
    const start = safePageIndex * PAGE_SIZE
    return visibleShipments.slice(start, start + PAGE_SIZE)
  }, [visibleShipments, safePageIndex])

  const awaitingIds = useMemo(
    () =>
      statusFilteredShipments
        .filter((s) => canCreateShipment(s))
        .map((s) => s.order_id),
    [statusFilteredShipments]
  )

  const unprintedIds = useMemo(
    () =>
      statusFilteredShipments
        .filter((s) => Boolean(s.waybill_id) && !s.label_printed_at)
        .map((s) => s.order_id),
    [statusFilteredShipments]
  )

  const printedCount = useMemo(
    () => statusFilteredShipments.filter((s) => Boolean(s.label_printed_at)).length,
    [statusFilteredShipments]
  )

  const selectedDispatchIds = useMemo(
    () => selectedIds.filter((id) => awaitingIds.includes(id)),
    [selectedIds, awaitingIds]
  )

  const selectedPrintIds = useMemo(
    () =>
      selectedIds.filter((id) =>
        statusFilteredShipments.some(
          (s) => s.order_id === id && Boolean(s.waybill_id)
        )
      ),
    [selectedIds, statusFilteredShipments]
  )

  const columns = useMemo(
    () =>
      buildShipmentColumns({
        shippingMode,
        copiedId,
        creatingOrderId,
        simulatingId,
        canDispatchPickup,
        onCopyWaybill,
        onCreateShipment,
        onSimulateStep,
        onSelectShipment,
        onPrintLabel,
      }),
    [
      shippingMode,
      copiedId,
      creatingOrderId,
      simulatingId,
      canDispatchPickup,
      onCopyWaybill,
      onCreateShipment,
      onSimulateStep,
      onSelectShipment,
      onPrintLabel,
    ]
  )

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchQueryChange,
          placeholder: "Cari ID pesanan, resi, penerima, kurir...",
        }}
        filters={
          <AdminSegmentedControl
            label="Filter status pengiriman"
            options={statusTabOptions}
            value={activeTab}
            onChange={handleTabChange}
            className="flex-wrap"
          />
        }
      />

      <ShipmentPrintToolbar
        totalCount={statusFilteredShipments.length}
        unprintedCount={unprintedIds.length}
        printedCount={printedCount}
        printFilter={printFilter}
        onPrintFilterChange={setPrintFilter}
        selectedCount={selectedIds.length}
        selectedPrintCount={selectedPrintIds.length}
        selectedDispatchCount={selectedDispatchIds.length}
        unprintedIds={unprintedIds}
        awaitingIds={awaitingIds}
        onSelectIds={setSelectedIds}
        paperSize={paperSize}
        onPaperSizeChange={setPaperSize}
        batchPrinting={batchPrinting}
        batchDispatching={batchDispatching}
        canDispatchPickup={canDispatchPickup}
        onTriggerBatchPrint={async () => {
          await onBatchPrint(selectedPrintIds, paperSize)
          setSelectedIds([])
        }}
        onTriggerBatchDispatch={async () => {
          await onBatchCreateShipment(selectedDispatchIds)
          setSelectedIds([])
        }}
      />

      <AdminDataTable
        columns={columns}
        rows={paginatedShipments}
        getRowId={(row) => row.order_id}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onRowClick={(row) => onSelectShipment(row.id)}
        loading={loading}
        empty={
          <AdminEmptyState
            title="Tidak ada pengiriman sesuai filter"
            description="Ubah kata kunci pencarian, status pengiriman, atau filter status cetak untuk melihat data lainnya."
          />
        }
        footer={
          total > 0 ? (
            <Table.Pagination
              className="px-0 py-0"
              count={total}
              pageSize={PAGE_SIZE}
              pageIndex={safePageIndex}
              pageCount={pageCount}
              canPreviousPage={safePageIndex > 0 && !loading}
              canNextPage={safePageIndex + 1 < pageCount && !loading}
              previousPage={() => setPageIndex((prev) => Math.max(0, prev - 1))}
              nextPage={() =>
                setPageIndex((prev) => Math.min(pageCount - 1, prev + 1))
              }
              translations={{
                of: "dari",
                results: "pengiriman",
                pages: "halaman",
                prev: "Sebelumnya",
                next: "Berikutnya",
              }}
            />
          ) : null
        }
      />
    </AdminPanel>
  )
}

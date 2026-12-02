import { useMemo, useState } from "react"
import type { ProviderMode } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import {
  type PrintFilterType,
  ShipmentPrintToolbar,
} from "./shipment-print-toolbar"
import {
  formatDateTimeId,
  formatRupiah,
  getStatusToneStyle,
} from "../../lib/format"
import { MagnifyingGlass, MapPin, SectionCard } from "../ui"
import {
  type AdminShippingCounts,
  type AdminShippingItem,
  type AdminShippingStatusFilter,
  canCreateShipment,
  canSimulateStep,
  getShipmentStatusMeta,
  SHIPMENT_STATUS_TABS,
} from "./types"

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
  const [printFilter, setPrintFilter] = useState<PrintFilterType>("all")
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [paperSize, setPaperSize] = useState<"thermal" | "a4">("thermal")

  const visibleShipments = useMemo(() => {
    if (printFilter === "unprinted") {
      return shipments.filter((s) => Boolean(s.waybill_id) && !s.label_printed_at)
    }
    if (printFilter === "printed") {
      return shipments.filter((s) => Boolean(s.label_printed_at))
    }
    return shipments
  }, [shipments, printFilter])

  const visibleOrderIds = useMemo(() => visibleShipments.map((s) => s.order_id), [visibleShipments])
  const awaitingIds = useMemo(
    () => shipments.filter((s) => canCreateShipment(s)).map((s) => s.order_id),
    [shipments]
  )
  const unprintedIds = useMemo(
    () => shipments.filter((s) => Boolean(s.waybill_id) && !s.label_printed_at).map((s) => s.order_id),
    [shipments]
  )
  const printedCount = useMemo(
    () => shipments.filter((s) => Boolean(s.label_printed_at)).length,
    [shipments]
  )
  const selectedDispatchIds = useMemo(
    () => selectedIds.filter((id) => awaitingIds.includes(id)),
    [selectedIds, awaitingIds]
  )
  const selectedPrintIds = useMemo(
    () => selectedIds.filter((id) => shipments.some((s) => s.order_id === id && Boolean(s.waybill_id))),
    [selectedIds, shipments]
  )
  const allVisibleSelected =
    visibleOrderIds.length > 0 && visibleOrderIds.every((id) => selectedIds.includes(id))

  const toggleSelectAll = () => {
    setSelectedIds(allVisibleSelected ? [] : visibleOrderIds)
  }
  const toggleRow = (orderId: string) => {
    setSelectedIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    )
  }
  return (
    <SectionCard
      title="Daftar Pengiriman & Resi"
      subtitle="Buat resi, jadwalkan penjemputan kurir, dan pantau pengiriman secara real-time."
      actions={
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
          }}
        >
          <MagnifyingGlass className="w-3.5 h-3.5 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Cari ID pesanan, resi, penerima..."
            className="bg-transparent text-xs outline-none w-52"
            style={{ color: "var(--id-text)" }}
          />
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {SHIPMENT_STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.id
          const count = counts[tab.id] ?? 0
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStatusFilterChange(tab.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor: active
                  ? "var(--id-primary)"
                  : "var(--id-surface-subtle)",
                color: active ? "#ffffff" : "var(--id-text)",
                border: `1px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
              }}
            >
              <span>{tab.label}</span>
              <span
                className="px-1.5 py-0.5 rounded text-[10px] font-mono"
                style={{
                  backgroundColor: active
                    ? "rgba(255,255,255,0.2)"
                    : "var(--id-surface)",
                  color: active ? "#ffffff" : "var(--id-text-muted)",
                }}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      <ShipmentPrintToolbar
        totalCount={shipments.length}
        unprintedCount={unprintedIds.length}
        printedCount={printedCount}
        printFilter={printFilter}
        onPrintFilterChange={setPrintFilter}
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

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              className="text-xs"
              style={{
                borderBottom: "1px solid var(--id-border)",
                color: "var(--id-text-muted)",
              }}
            >
              <th className="py-3 px-2 w-8">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  disabled={visibleOrderIds.length === 0}
                  onChange={toggleSelectAll}
                  aria-label="Pilih semua pesanan"
                  className="cursor-pointer"
                />
              </th>
              <th className="py-3 px-3 font-semibold">Pesanan</th>
              <th className="py-3 px-3 font-semibold">Penerima &amp; Tujuan</th>
              <th className="py-3 px-3 font-semibold">Kurir &amp; Layanan</th>
              <th className="py-3 px-3 font-semibold">Nomor Resi</th>
              <th className="py-3 px-3 font-semibold">Ongkir</th>
              <th className="py-3 px-3 font-semibold">Status</th>
              <th className="py-3 px-3 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-10 text-center text-sm"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Memuat data pengiriman...
                </td>
              </tr>
            ) : visibleShipments.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-10 text-center text-sm"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Tidak ada pengiriman yang cocok dengan filter saat ini.
                </td>
              </tr>
            ) : (
              visibleShipments.map((item) => {
                const statusMeta = getShipmentStatusMeta(item.status)
                const badgeStyle = getStatusToneStyle(statusMeta.tone)
                const showCreate = canCreateShipment(item)
                const showSimulate = canSimulateStep(item, shippingMode)
                const simTargetId = item.shipment_id ?? item.id
                const isCreating = creatingOrderId === item.order_id
                const isSimulating = simulatingId === simTargetId
                const dest = item.destination_snapshot

                return (
                  <tr
                    key={item.id}
                    style={{ borderBottom: "1px solid var(--id-border)" }}
                  >
                    <td className="py-3.5 px-2 align-top">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.order_id)}
                        onChange={() => toggleRow(item.order_id)}
                        aria-label={`Pilih pesanan ${item.display_id}`}
                        className="cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-3 align-top">
                      <div
                        className="font-mono text-xs font-semibold"
                        style={{ color: "var(--id-heading)" }}
                      >
                        {item.display_id}
                      </div>
                      <div
                        className="text-[11px] mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        {formatDateTimeId(item.updated_at)}
                      </div>
                      <div
                        className="text-[11px] mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        {item.item_count} item • {formatRupiah(item.gross_amount)}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top">
                      <div
                        className="text-sm font-semibold"
                        style={{ color: "var(--id-text)" }}
                      >
                        {dest.recipientName || "Pelanggan"}
                      </div>
                      <div
                        className="text-xs flex items-center gap-1 mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>
                          {[dest.district, dest.city, dest.postalCode]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top">
                      <div
                        className="text-xs font-semibold"
                        style={{ color: "var(--id-text)" }}
                      >
                        {item.courier_name} — {item.service_name}
                      </div>
                      <div
                        className="text-[11px] mt-0.5 font-mono"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        {item.courier_code.toUpperCase()} /{" "}
                        {item.courier_service_code}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top">
                      {item.waybill_id ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-mono text-xs font-medium"
                              style={{ color: "var(--id-text)" }}
                            >
                              {item.waybill_id}
                            </span>
                            <button
                              type="button"
                              onClick={() => onCopyWaybill(item)}
                              className="px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer"
                              style={{
                                backgroundColor: "var(--id-surface-subtle)",
                                border: "1px solid var(--id-border)",
                                color: "var(--id-text-muted)",
                              }}
                            >
                              {copiedId === item.id ? "Disalin" : "Salin"}
                            </button>
                          </div>
                          <div>
                            <span
                              className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold"
                              style={getStatusToneStyle(
                                item.label_printed_at ? "success" : "warning"
                              )}
                            >
                              {item.label_printed_at
                                ? `Sudah Dicetak (${item.label_print_count ?? 1}x)`
                                : "Belum Dicetak"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span
                          className="text-xs italic"
                          style={{ color: "var(--id-text-muted)" }}
                        >
                          Belum diterbitkan
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 align-top">
                      <div
                        className="font-mono text-xs font-semibold"
                        style={{ color: "var(--id-text)" }}
                      >
                        {formatRupiah(item.shipping_fee)}
                      </div>
                      {item.insurance_fee > 0 && (
                        <div
                          className="text-[11px] mt-0.5"
                          style={{ color: "var(--id-text-muted)" }}
                        >
                          Asuransi: {formatRupiah(item.insurance_fee)}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 align-top">
                      <span
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold"
                        style={badgeStyle}
                      >
                        {statusMeta.label}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 align-top text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {showCreate && (
                          <button
                            type="button"
                            disabled={!canDispatchPickup || isCreating}
                            title={
                              !canDispatchPickup
                                ? "Perlu izin “Minta Pickup Kurir & Cetak Label Massal”"
                                : undefined
                            }
                            onClick={() => onCreateShipment(item)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                            style={{
                              backgroundColor: "var(--id-primary)",
                              color: "#ffffff",
                            }}
                          >
                            {isCreating
                              ? "Memproses..."
                              : "Buat Resi & Minta Pickup"}
                          </button>
                        )}

                        {showSimulate && (
                          <button
                            type="button"
                            disabled={!canDispatchPickup || isSimulating}
                            title={
                              !canDispatchPickup
                                ? "Perlu izin “Minta Pickup Kurir & Cetak Label Massal”"
                                : undefined
                            }
                            onClick={() => onSimulateStep(item)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                            style={{
                              backgroundColor: "var(--id-badge-teal-bg)",
                              border: "1px solid var(--id-badge-teal-border)",
                              color: "var(--id-teal)",
                            }}
                          >
                            {isSimulating
                              ? "Simulasi..."
                              : "Simulasikan Progres Kurir"}
                          </button>
                        )}

                        {item.waybill_id && (
                          <button
                            type="button"
                            onClick={() => onPrintLabel(item.order_id)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                            style={{
                              backgroundColor: "var(--id-bg-surface)",
                              border: "1px solid var(--id-primary)",
                              color: "var(--id-primary)",
                            }}
                          >
                            Cetak Resi
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectShipment(item.id)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: "var(--id-surface-subtle)",
                            border: "1px solid var(--id-border)",
                            color: "var(--id-text)",
                          }}
                        >
                          Lacak
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </SectionCard>
  )
}

import { Button } from "@medusajs/ui"
import type { ProviderMode } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  type AdminDataColumn,
  AdminStatusBadge,
  ArrowPath,
  ArrowUpRightOnBox,
  CubeSolid,
  DocumentText,
  Eye,
  MapPin,
  TruckFast,
} from "../ui"
import {
  type AdminShippingItem,
  canCreateShipment,
  canSimulateStep,
  getShipmentStatusMeta,
} from "./types"

export interface BuildShipmentColumnsParams {
  shippingMode: ProviderMode
  copiedId: string | null
  creatingOrderId: string | null
  simulatingId: string | null
  canDispatchPickup: boolean
  onCopyWaybill: (shipment: AdminShippingItem) => void
  onCreateShipment: (shipment: AdminShippingItem) => void
  onSimulateStep: (shipment: AdminShippingItem) => void
  onSelectShipment: (shipmentId: string) => void
  onPrintLabel: (orderId: string) => void
}

/**
 * Builds the 5 data columns for the UI Kit v2 shipping table
 * (checkbox selection column is managed natively by AdminDataTable `selectable`).
 */
export function buildShipmentColumns({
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
}: BuildShipmentColumnsParams): AdminDataColumn<AdminShippingItem>[] {
  const openOrderDetail = (orderId: string) => {
    navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(orderId)}`)
  }

  return [
    {
      key: "order",
      header: "Nomor Pesanan",
      render: (item) => (
        <div className="flex flex-col py-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              openOrderDetail(item.order_id)
            }}
            className="w-fit font-mono text-xs font-semibold hover:underline text-left cursor-pointer"
            style={{ color: "var(--id-primary)" }}
          >
            {item.display_id}
          </button>
          <span
            className="text-[11px] mt-0.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            {formatDateTimeId(item.updated_at)}
          </span>
          <span
            className="text-[11px]"
            style={{ color: "var(--id-text-muted)" }}
          >
            {item.item_count} item · {formatRupiah(item.gross_amount)}
          </span>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Pelanggan & Tujuan",
      render: (item) => {
        const dest = item.destination_snapshot
        const locationText = [dest.district, dest.city, dest.postalCode]
          .filter(Boolean)
          .join(", ")
        return (
          <div className="flex flex-col py-0.5">
            <span
              className="text-sm font-semibold"
              style={{ color: "var(--id-text)" }}
            >
              {dest.recipientName || "Pelanggan"}
            </span>
            {dest.recipientPhone ? (
              <span
                className="text-[11px] font-mono"
                style={{ color: "var(--id-text-muted)" }}
              >
                {dest.recipientPhone}
              </span>
            ) : null}
            <span
              className="text-xs flex items-center gap-1 mt-0.5"
              style={{ color: "var(--id-text-muted)" }}
            >
              <MapPin className="w-3 h-3 shrink-0" />
              <span>{locationText || "Alamat belum lengkap"}</span>
            </span>
          </div>
        )
      },
    },
    {
      key: "courier_waybill",
      header: "Kurir & Nomor Resi",
      render: (item) => (
        <div className="flex flex-col gap-1 py-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--id-text)" }}
            >
              {item.courier_name} — {item.service_name}
            </span>
            <span
              className="font-mono text-[11px]"
              style={{ color: "var(--id-text-muted)" }}
            >
              ({item.courier_code.toUpperCase()}/{item.courier_service_code})
            </span>
          </div>
          <div
            className="text-[11px] font-mono"
            style={{ color: "var(--id-text-muted)" }}
          >
            Ongkir: {formatRupiah(item.shipping_fee)}
            {item.insurance_fee > 0
              ? ` · Asuransi: ${formatRupiah(item.insurance_fee)}`
              : ""}
          </div>
          {item.waybill_id ? (
            <div className="flex items-center gap-1.5">
              <span
                className="font-mono text-xs font-medium"
                style={{ color: "var(--id-heading)" }}
              >
                {item.waybill_id}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onCopyWaybill(item)
                }}
                className="px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  border: "1px solid var(--id-border)",
                  color: "var(--id-text-muted)",
                }}
              >
                {copiedId === item.id ? "Disalin" : "Salin"}
              </button>
            </div>
          ) : (
            <span
              className="text-xs italic"
              style={{ color: "var(--id-text-muted)" }}
            >
              Resi belum diterbitkan
            </span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status Pengiriman",
      render: (item) => {
        const statusMeta = getShipmentStatusMeta(item.status)
        const printCount = item.label_print_count ?? (item.label_printed_at ? 1 : 0)
        return (
          <div className="flex flex-col items-start gap-1 py-0.5">
            <AdminStatusBadge tone={statusMeta.tone} label={statusMeta.label} />
            {item.waybill_id ? (
              item.label_printed_at ? (
                <span
                  title={`Terakhir dicetak: ${formatDateTimeId(item.label_printed_at)}`}
                >
                  <AdminStatusBadge
                    tone="neutral"
                    label={`Dicetak ${printCount}x`}
                  />
                </span>
              ) : (
                <AdminStatusBadge tone="warning" label="Belum Dicetak" />
              )
            ) : null}
          </div>
        )
      },
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (item) => {
        const showCreate = canCreateShipment(item)
        const showSimulate = canSimulateStep(item, shippingMode)
        const simTargetId = item.shipment_id ?? item.id
        const isCreating = creatingOrderId === item.order_id
        const isSimulating = simulatingId === simTargetId

        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Lacak Pengiriman",
              icon: <TruckFast className="w-4 h-4" />,
              onClick: () => onSelectShipment(item.id),
            },
            ...(item.waybill_id
              ? [
                  {
                    label: "Cetak Label",
                    icon: <CubeSolid className="w-4 h-4" />,
                    onClick: () => onPrintLabel(item.order_id),
                  },
                  {
                    label: "Salin Nomor Resi",
                    icon: <DocumentText className="w-4 h-4" />,
                    onClick: () => onCopyWaybill(item),
                  },
                ]
              : []),
            ...(showSimulate
              ? [
                  {
                    label: isSimulating
                      ? "Mensimulasikan..."
                      : "Simulasi Tahap Berikutnya",
                    icon: <ArrowPath className="w-4 h-4" />,
                    disabled: !canDispatchPickup || isSimulating,
                    onClick: () => onSimulateStep(item),
                  },
                ]
              : []),
          ],
        }

        const orderGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Lihat Detail Pesanan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              onClick: () => openOrderDetail(item.order_id),
            },
          ],
        }

        return (
          <div
            className="inline-flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {showCreate ? (
              <span
                title={
                  !canDispatchPickup
                    ? "Perlu izin “Minta Pickup Kurir & Cetak Label Massal”"
                    : undefined
                }
              >
                <Button
                  type="button"
                  variant="primary"
                  size="small"
                  disabled={!canDispatchPickup || isCreating}
                  onClick={() => onCreateShipment(item)}
                >
                  {isCreating ? "Memproses..." : "Buat Resi"}
                </Button>
              </span>
            ) : item.waybill_id ? (
              <Button
                type="button"
                variant="secondary"
                size="small"
                onClick={() => onPrintLabel(item.order_id)}
              >
                <CubeSolid className="w-3.5 h-3.5" />
                Cetak Resi
              </Button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="small"
                onClick={() => onSelectShipment(item.id)}
              >
                <Eye className="w-3.5 h-3.5" />
                Lacak
              </Button>
            )}

            <AdminActionMenu
              ariaLabel={`Aksi untuk pengiriman ${item.display_id}`}
              groups={[primaryGroup, orderGroup]}
            />
          </div>
        )
      },
    },
  ]
}

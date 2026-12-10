import { Button, Table } from "@medusajs/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  Eye,
  TruckFast,
} from "../ui"
import {
  canShipOrPrintOrder,
  formatOrderDisplayId,
  formatPaymentChannel,
  getMidtransPaymentMeta,
  getOrderShippingMeta,
  type InterdispoOrderItem,
  ORDER_PAYMENT_SEGMENT_OPTIONS,
  type OrderPaymentSegment,
} from "./interdispo-orders-helpers"

export interface OrderListPanelProps {
  orders: InterdispoOrderItem[]
  total: number
  offset: number
  limit: number
  loading: boolean
  segment: OrderPaymentSegment
  searchQuery: string
  canManageShipping: boolean
  onSearchChange: (q: string) => void
  onSegmentChange: (next: OrderPaymentSegment) => void
  onOffsetChange: (nextOffset: number) => void
}

/**
 * Standard UI Kit v2 order list panel focused on transactions and overall status.
 * Bulk shipping, waybill printing, and courier tracking live in Pengiriman & Resi.
 */
export function OrderListPanel({
  orders,
  total,
  offset,
  limit,
  loading,
  segment,
  searchQuery,
  canManageShipping,
  onSearchChange,
  onSegmentChange,
  onOffsetChange,
}: OrderListPanelProps) {

  const columns: AdminDataColumn<InterdispoOrderItem>[] = [
    {
      key: "order",
      header: "Pesanan",
      render: (row) => {
        const orderId = row.order_id || row.id || ""
        const displayId = formatOrderDisplayId(row.display_id, orderId)
        return (
          <div className="flex flex-col py-0.5">
            <span className="font-mono text-xs font-semibold text-ui-fg-base">
              {displayId}
            </span>
            {row.midtrans_order_id ? (
              <span
                className="font-mono text-[11px] text-ui-fg-subtle truncate max-w-[190px]"
                title={row.midtrans_order_id}
              >
                {row.midtrans_order_id}
              </span>
            ) : null}
            <span className="text-[11px] text-ui-fg-muted">
              {formatDateTimeId(row.created_at)}
            </span>
          </div>
        )
      },
    },
    {
      key: "customer",
      header: "Pelanggan",
      render: (row) => (
        <div className="flex flex-col py-0.5">
          <span className="font-semibold text-ui-fg-base">
            {row.customer_name || "Pelanggan Tamu"}
          </span>
          <span className="text-xs text-ui-fg-subtle">
            {row.customer_email || "—"}
          </span>
        </div>
      ),
    },
    {
      key: "gross_amount",
      header: "Total",
      align: "right",
      mono: true,
      render: (row) => (
        <span className="font-semibold text-ui-fg-base whitespace-nowrap">
          {formatRupiah(Number(row.gross_amount || 0))}
        </span>
      ),
    },
    {
      key: "payment",
      header: "Pembayaran",
      render: (row) => {
        const paymentMeta = getMidtransPaymentMeta(row.payment_status)
        return (
          <div className="flex flex-col items-start gap-1 py-0.5">
            <AdminStatusBadge tone={paymentMeta.tone} label={paymentMeta.label} />
            <span className="text-xs text-ui-fg-subtle">
              {formatPaymentChannel(row.payment_channel)}
            </span>
          </div>
        )
      },
    },
    {
      key: "shipping",
      header: "Pengiriman",
      render: (row) => {
        if (!canShipOrPrintOrder(row.payment_status)) {
          return (
            <span className="text-xs text-ui-fg-muted" title="Pengiriman aktif setelah pembayaran lunas">
              —
            </span>
          )
        }
        const shippingMeta = getOrderShippingMeta(row.shipping_status)
        const courierText = row.courier_name
          ? `${row.courier_name}${row.service_name ? ` · ${row.service_name}` : ""}`
          : null

        return (
          <div className="flex flex-col items-start gap-1 py-0.5">
            <AdminStatusBadge tone={shippingMeta.tone} label={shippingMeta.label} />
            {courierText ? (
              <span className="text-xs text-ui-fg-subtle">{courierText}</span>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => {
        const orderId = row.order_id || row.id || ""
        const displayId = formatOrderDisplayId(row.display_id, orderId)
        const eligibleForShipping = canShipOrPrintOrder(row.payment_status)
        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Lihat Detail",
              icon: <Eye className="w-4 h-4" />,
              disabled: !orderId,
              onClick: () => {
                if (orderId) {
                  navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(orderId)}`)
                }
              },
            },
            ...(canManageShipping && eligibleForShipping
              ? [
                  {
                    label: "Buka Pengiriman & Resi",
                    icon: <TruckFast className="w-4 h-4" />,
                    onClick: () => navigateAdmin("/app/shipping"),
                  },
                ]
              : []),
          ],
        }
        const advancedGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Buka Tampilan Lanjutan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              disabled: !orderId,
              onClick: () => {
                if (orderId) {
                  navigateAdmin(`/app/orders/${encodeURIComponent(orderId)}`)
                }
              },
            },
          ],
        }

        return (
          <div
            className="inline-flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="secondary"
              size="small"
              disabled={!orderId}
              onClick={() => {
                if (orderId) {
                  navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(orderId)}`)
                }
              }}
            >
              <Eye className="w-3.5 h-3.5" />
              Detail
            </Button>
            <AdminActionMenu
              ariaLabel={`Aksi untuk pesanan ${displayId}`}
              groups={[primaryGroup, advancedGroup]}
            />
          </div>
        )
      },
    },
  ]

  const hasPrev = offset > 0
  const hasNext = offset + limit < total
  const pageIndex = Math.floor(offset / limit)
  const pageCount = Math.max(1, Math.ceil(total / limit))

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari ID pesanan, transaksi, pelanggan, atau resi...",
        }}
        filters={
          <AdminSegmentedControl
            label="Filter status pembayaran pesanan"
            options={ORDER_PAYMENT_SEGMENT_OPTIONS}
            value={segment}
            onChange={onSegmentChange}
          />
        }
      />

      <AdminDataTable
        columns={columns}
        rows={orders}
        getRowId={(row) => row.order_id || row.id || String(row.display_id)}
        loading={loading}
        onRowClick={(row) => {
          const orderId = row.order_id || row.id || ""
          if (orderId) {
            navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(orderId)}`)
          }
        }}
        empty={
          <AdminEmptyState
            title="Belum ada pesanan sesuai filter"
            description="Ubah kata kunci pencarian atau filter status pembayaran untuk melihat pesanan lainnya."
          />
        }
        footer={
          total > 0 ? (
            <Table.Pagination
              className="px-0 py-0"
              count={total}
              pageSize={limit}
              pageIndex={pageIndex}
              pageCount={pageCount}
              canPreviousPage={hasPrev && !loading}
              canNextPage={hasNext && !loading}
              previousPage={() => onOffsetChange(Math.max(0, offset - limit))}
              nextPage={() => onOffsetChange(offset + limit)}
              translations={{
                of: "dari",
                results: "pesanan",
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

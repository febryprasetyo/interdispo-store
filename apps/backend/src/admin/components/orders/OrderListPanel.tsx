import { Button, Copy, Table, toast } from "@medusajs/ui"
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
  CubeSolid,
  DocumentText,
  Eye,
} from "../ui"
import {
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
  onSearchChange: (q: string) => void
  onSegmentChange: (next: OrderPaymentSegment) => void
  onOffsetChange: (nextOffset: number) => void
  onPrintLabel: (orderId: string) => void
}

/**
 * Standard UI Kit v2 order list panel with segmented payment filter, search,
 * 6 operational columns, quick label print button, overflow action menu, and pagination.
 */
export function OrderListPanel({
  orders,
  total,
  offset,
  limit,
  loading,
  segment,
  searchQuery,
  onSearchChange,
  onSegmentChange,
  onOffsetChange,
  onPrintLabel,
}: OrderListPanelProps) {
  const handleCopyWaybill = async (waybillId: string) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      toast.error("Browser tidak mendukung penyalinan otomatis.")
      return
    }
    try {
      await navigator.clipboard.writeText(waybillId)
      toast.success("Nomor resi berhasil disalin.")
    } catch {
      toast.error("Gagal menyalin nomor resi.")
    }
  }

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
        const shippingMeta = getOrderShippingMeta(row.shipping_status)
        const courierText = row.courier_name
          ? `${row.courier_name}${row.service_name ? ` · ${row.service_name}` : ""}`
          : "Kurir belum ditetapkan"

        return (
          <div className="flex flex-col items-start gap-1 py-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <AdminStatusBadge tone={shippingMeta.tone} label={shippingMeta.label} />
              {row.label_print_count > 0 ? (
                <span
                  title={
                    row.label_printed_at
                      ? `Terakhir dicetak: ${formatDateTimeId(row.label_printed_at)}`
                      : undefined
                  }
                >
                  <AdminStatusBadge
                    tone="neutral"
                    label={`Dicetak ${row.label_print_count}x`}
                  />
                </span>
              ) : null}
            </div>
            <span className="text-xs text-ui-fg-subtle">{courierText}</span>
            {row.waybill_id ? (
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs text-ui-fg-base">
                  {row.waybill_id}
                </span>
                <span onClick={(e) => e.stopPropagation()}>
                  <Copy content={row.waybill_id} variant="mini" />
                </span>
              </div>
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
            {
              label: "Cetak Resi",
              icon: <CubeSolid className="w-4 h-4" />,
              disabled: !orderId,
              onClick: () => {
                if (orderId) onPrintLabel(orderId)
              },
            },
            ...(row.waybill_id
              ? [
                  {
                    label: "Salin Resi",
                    icon: <DocumentText className="w-4 h-4" />,
                    onClick: () => void handleCopyWaybill(row.waybill_id as string),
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
                if (orderId) onPrintLabel(orderId)
              }}
            >
              <CubeSolid className="w-3.5 h-3.5" />
              Cetak Resi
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

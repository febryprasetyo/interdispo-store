import { Button, Copy } from "@medusajs/ui"
import type {
  AdminCustomerDetailPayload,
  AdminCustomerOrderSummary,
  ReturnClaimRecord,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId, formatRupiah } from "../../lib/format"
import {
  AdminActionMenu,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminPanel,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  Eye,
  MapPin,
} from "../ui"
import {
  formatPhoneDisplay,
  getAccountStatusBadge,
  getCustomerOrderPaymentMeta,
  getCustomerOrderShippingMeta,
  getCustomerReturnMeta,
  getSegmentBadge,
} from "./helpers"

export interface CustomerDetailSectionsProps {
  customer: AdminCustomerDetailPayload
}

/**
 * Renders customer profile summary with native Copy controls, group badges, and internal notes.
 */
export function CustomerProfileOverviewCard({ customer }: CustomerDetailSectionsProps) {
  const segMeta = getSegmentBadge(customer.has_account)
  const statusMeta = getAccountStatusBadge(customer.account_status)
  const phoneCopy = customer.whatsapp_e164 || customer.phone || ""

  return (
    <AdminPanel
      title="Profil & Catatan Internal Admin"
      description="Ringkasan identitas pelanggan, keanggotaan grup, dan catatan tim operasional."
      bodyClassName="flex flex-col gap-4"
    >
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-ui-fg-muted">Segmen &amp; Status Akun</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <AdminStatusBadge tone={segMeta.tone} label={segMeta.label} />
            <AdminStatusBadge tone={statusMeta.tone} label={statusMeta.label} />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-ui-fg-muted">Alamat Email</span>
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-ui-fg-base">
              {customer.email || "—"}
            </span>
            {customer.email ? <Copy content={customer.email} variant="mini" /> : null}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-ui-fg-muted">Telepon / WhatsApp</span>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-medium text-ui-fg-base">
              {formatPhoneDisplay(customer.phone, customer.whatsapp_e164)}
            </span>
            {phoneCopy ? <Copy content={phoneCopy} variant="mini" /> : null}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-ui-fg-muted">Terdaftar Sejak</span>
          <span className="text-sm text-ui-fg-base">{formatDateTimeId(customer.created_at)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-ui-border-base pt-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-ui-fg-muted">Grup Pelanggan</span>
          {customer.groups.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {customer.groups.map((g) => (
                <AdminStatusBadge key={g.id} tone="info" label={g.name} />
              ))}
            </div>
          ) : (
            <span className="text-xs text-ui-fg-muted">Belum tergabung dalam grup mana pun.</span>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-ui-fg-muted">Catatan Internal Admin / CS</span>
          <p className="rounded-md border border-ui-border-base bg-ui-bg-subtle px-3 py-2 text-sm text-ui-fg-base">
            {customer.admin_notes || "Belum ada catatan internal."}
          </p>
        </div>
      </div>

      {customer.account_status === "suspended" ? (
        <div className="rounded-lg border border-ui-tag-red-border bg-ui-tag-red-bg px-4 py-3 text-sm text-ui-tag-red-text">
          <p className="font-semibold">Akun ini sedang ditangguhkan</p>
          <p className="mt-0.5 text-xs">
            Alasan: {customer.suspended_reason || "Tidak ada catatan alasan"} • Sejak{" "}
            {formatDateTimeId(customer.suspended_at)}
          </p>
        </div>
      ) : null}
    </AdminPanel>
  )
}

/**
 * Renders saved addresses, order history, and return claims panels with Medusa-native row ActionMenus.
 */
export function CustomerDetailSections({ customer }: CustomerDetailSectionsProps) {
  const orderColumns: AdminDataColumn<AdminCustomerOrderSummary>[] = [
    {
      key: "display_id",
      header: "ID Pesanan",
      mono: true,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-ui-fg-base">{row.display_id}</span>
      ),
    },
    {
      key: "created_at",
      header: "Tanggal",
      render: (row) => (
        <span className="text-xs text-ui-fg-subtle">{formatDateTimeId(row.created_at)}</span>
      ),
    },
    {
      key: "item_count",
      header: "Item",
      render: (row) => <span className="text-xs text-ui-fg-base">{row.item_count} produk</span>,
    },
    {
      key: "payment_status",
      header: "Pembayaran",
      render: (row) => {
        const meta = getCustomerOrderPaymentMeta(row.payment_status)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "shipping_status",
      header: "Pengiriman",
      render: (row) => {
        const meta = getCustomerOrderShippingMeta(row.shipping_status)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "waybill_id",
      header: "Kurir & Resi",
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-xs text-ui-fg-base">{row.courier_name || "—"}</span>
          {row.waybill_id ? (
            <span className="font-mono text-xs text-ui-fg-muted">{row.waybill_id}</span>
          ) : null}
        </div>
      ),
    },
    {
      key: "gross_amount",
      header: "Total",
      align: "right",
      render: (row) => (
        <span className="font-semibold text-ui-fg-base">{formatRupiah(row.gross_amount)}</span>
      ),
    },
    {
      key: "actions",
      header: "",
      width: 48,
      align: "right",
      render: (row) => (
        <AdminActionMenu
          ariaLabel={`Aksi pesanan ${row.display_id}`}
          groups={[
            {
              actions: [
                {
                  label: "Lihat Detail Pesanan",
                  icon: <Eye className="w-4 h-4" />,
                  onClick: () => navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(row.order_id)}`),
                },
                {
                  label: "Buka Daftar Pesanan",
                  icon: <ArrowUpRightOnBox className="w-4 h-4" />,
                  onClick: () => navigateAdmin("/app/interdispo-orders"),
                },
              ],
            },
          ]}
        />
      ),
    },
  ]

  const returnColumns: AdminDataColumn<ReturnClaimRecord>[] = [
    {
      key: "display_id",
      header: "No. Pesanan",
      mono: true,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-ui-fg-base">{row.display_id}</span>
      ),
    },
    {
      key: "reason",
      header: "Alasan & Ringkasan",
      render: (row) => (
        <div className="flex flex-col gap-0.5 max-w-md">
          <span className="text-xs font-medium text-ui-fg-base">{row.reason}</span>
          <span className="text-xs text-ui-fg-muted line-clamp-2">{row.description}</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const meta = getCustomerReturnMeta(row.status)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "refund_amount",
      header: "Nilai Refund",
      align: "right",
      render: (row) => (
        <span className="font-semibold text-ui-fg-base">{formatRupiah(row.refund_amount)}</span>
      ),
    },
    {
      key: "created_at",
      header: "Tanggal Klaim",
      render: (row) => (
        <span className="text-xs text-ui-fg-subtle">{formatDateTimeId(row.created_at)}</span>
      ),
    },
    {
      key: "actions",
      header: "",
      width: 48,
      align: "right",
      render: () => (
        <AdminActionMenu
          ariaLabel="Aksi klaim retur"
          groups={[
            {
              actions: [
                {
                  label: "Buka Retur & Refund",
                  icon: <ArrowUpRightOnBox className="w-4 h-4" />,
                  onClick: () => navigateAdmin("/app/returns"),
                },
              ],
            },
          ]}
        />
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-y-5">
      <AdminPanel
        title="Daftar Alamat Tersimpan"
        description="Alamat pengiriman yang tersimpan pada akun pelanggan beserta kode area Biteship."
      >
        {customer.addresses.length === 0 ? (
          <AdminEmptyState
            icon={<MapPin className="w-5 h-5" />}
            title="Belum ada alamat tersimpan"
            description="Alamat akan muncul di sini setelah pelanggan menambahkan alamat di buku alamat."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customer.addresses.map((addr) => (
              <div
                key={addr.id}
                className="flex flex-col gap-1.5 rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ui-fg-base">{addr.label}</span>
                  {addr.is_default ? <AdminStatusBadge tone="info" label="Utama" /> : null}
                </div>
                <p className="text-xs font-medium text-ui-fg-base">
                  {addr.recipient_name} • {addr.phone || "—"}
                </p>
                <p className="text-xs leading-5 text-ui-fg-subtle">
                  {addr.street_address}
                  {addr.district ? `, Kec. ${addr.district}` : ""}
                  {addr.city ? `, ${addr.city}` : ""}
                  {addr.province ? `, ${addr.province}` : ""}
                  {addr.postal_code ? ` ${addr.postal_code}` : ""}
                </p>
                {addr.area_id ? (
                  <p className="font-mono text-xs text-ui-fg-muted">
                    Area Biteship: {addr.area_id}
                  </p>
                ) : null}
                {addr.pinpoint_note ? (
                  <p className="text-xs text-ui-fg-muted">Patokan: {addr.pinpoint_note}</p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </AdminPanel>

      <AdminPanel
        title="Riwayat Pesanan"
        description="Daftar seluruh transaksi non-draft yang terhubung ke pelanggan ini."
        padding="flush"
        actions={
          <Button
            variant="secondary"
            size="small"
            onClick={() => navigateAdmin("/app/interdispo-orders")}
          >
            Lihat Semua
          </Button>
        }
      >
        <AdminDataTable
          columns={orderColumns}
          rows={customer.orders}
          getRowId={(row) => row.order_id}
          onRowClick={(row) => navigateAdmin(`/app/interdispo-orders/${encodeURIComponent(row.order_id)}`)}
          empty={
            <AdminEmptyState
              title="Belum ada riwayat pesanan"
              description="Pesanan pelanggan akan tercatat di sini setelah transaksi checkout dibuat."
            />
          }
        />
      </AdminPanel>

      <AdminPanel
        title="Riwayat Klaim Retur"
        description="Klaim retur dan pengembalian dana yang diajukan pelanggan."
        padding="flush"
        actions={
          <Button
            variant="secondary"
            size="small"
            onClick={() => navigateAdmin("/app/returns")}
          >
            Lihat Semua
          </Button>
        }
      >
        <AdminDataTable
          columns={returnColumns}
          rows={customer.return_claims}
          getRowId={(row) => row.id}
          onRowClick={() => navigateAdmin("/app/returns")}
          empty={
            <AdminEmptyState
              title="Belum ada klaim retur"
              description="Pelanggan ini belum pernah mengajukan komplain atau retur barang."
            />
          }
        />
      </AdminPanel>
    </div>
  )
}

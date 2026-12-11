import { Button, Copy } from "@medusajs/ui"
import { useState } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import { OrderPointsCard } from "../loyalty/OrderPointsCard"
import {
  AdminPanel,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  MapPin,
  Users,
} from "../ui"
import { getOrderShippingMeta } from "./interdispo-orders-helpers"
import {
  formatAddressDisplay,
  resolveOrderCustomerName,
  type OrderDetailRecord,
} from "./order-api"
import { useAdminAccess } from "../../lib/admin-access"
import { OrderEmailNotificationCard } from "./order-email-notification-card"

export interface OrderDetailSidebarProps {
  order: OrderDetailRecord
}

const QA_PACKING_ITEMS = [
  { id: "lot_expiry", label: "Verifikasi Lot / Batch & Expired Date" },
  { id: "sterile_seal", label: "Segel primer kemasan steril utuh" },
  { id: "outer_box", label: "Dus luar tahan tekanan & stiker Fragile" },
] as const

function extractOperationalNotes(order: OrderDetailRecord): {
  buyerNote: string | null
  internalNote: string | null
  metaPairs: Array<{ label: string; value: string }>
} {
  const meta = order.metadata ?? {}
  const str = (key: string): string | null => {
    const val = meta[key]
    return typeof val === "string" && val.trim() ? val.trim() : null
  }

  const buyerNote = str("buyer_note") || str("customer_note") || str("note")
  const internalNote = str("internal_note") || str("admin_note")

  const metaPairs: Array<{ label: string; value: string }> = [
    { label: "ID Pesanan Internal", value: order.id },
    { label: "Mata Uang", value: order.currencyCode },
  ]
  const areaId = str("biteship_destination_area_id") || str("area_id")
  if (areaId) metaPairs.push({ label: "Kode Area Pengiriman", value: areaId })
  const refCode = str("reference_id") || str("biteship_order_id")
  if (refCode) metaPairs.push({ label: "Referensi Ekspedisi", value: refCode })

  return { buyerNote, internalNote, metaPairs }
}

/**
 * Right 1/3 column of the Order Detail page: customer info, addresses,
 * operational notes, Poin Dispo, QA packing checklist, and email notifications.
 */
export function OrderDetailSidebar({ order }: OrderDetailSidebarProps) {
  const { can } = useAdminAccess()
  const [checkedQa, setCheckedQa] = useState<Record<string, boolean>>({
    lot_expiry: true,
    sterile_seal: true,
    outer_box: true,
  })

  const customerName = resolveOrderCustomerName(order)
  const customerPhone =
    order.customer?.phone ||
    order.shippingAddress?.phone ||
    order.billingAddress?.phone ||
    null
  const shippingAddr = formatAddressDisplay(order.shippingAddress)
  const billingAddr = formatAddressDisplay(order.billingAddress)
  const { buyerNote, internalNote, metaPairs } = extractOperationalNotes(order)

  const qaCompletedCount = QA_PACKING_ITEMS.filter((item) => checkedQa[item.id]).length
  const isAllQaVerified = qaCompletedCount === QA_PACKING_ITEMS.length
  const shippingMeta = getOrderShippingMeta(order.interdispo?.shipping_status)

  const toggleQa = (id: string) => {
    setCheckedQa((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Informasi Pelanggan */}
      <AdminPanel
        title="Informasi Pelanggan"
        actions={
          order.customer?.id ? (
            <Button
              variant="transparent"
              size="small"
              onClick={() =>
                navigateAdmin(
                  `/app/interdispo-customers/${encodeURIComponent(order.customer!.id)}`
                )
              }
            >
              <span>Profil</span>
              <ArrowUpRightOnBox className="w-3.5 h-3.5" />
            </Button>
          ) : null
        }
      >
        <div className="flex flex-col gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--id-tint)",
                color: "var(--id-primary)",
              }}
            >
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: "var(--id-heading)" }}>
                {customerName}
              </p>
              <p className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                {order.customer?.id ? "Pelanggan Terdaftar" : "Pelanggan Tamu"}
              </p>
            </div>
          </div>

          <div
            className="pt-2.5 border-t flex flex-col gap-2"
            style={{ borderColor: "var(--id-border)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: "var(--id-text-muted)" }}>Email</span>
              {order.email ? (
                <div className="flex items-center gap-1 min-w-0">
                  <span className="truncate font-medium" style={{ color: "var(--id-text)" }}>
                    {order.email}
                  </span>
                  <Copy content={order.email} variant="mini" />
                </div>
              ) : (
                <span style={{ color: "var(--id-text-muted)" }}>—</span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span style={{ color: "var(--id-text-muted)" }}>Telepon / WA</span>
              {customerPhone ? (
                <div className="flex items-center gap-1">
                  <span className="font-medium font-mono" style={{ color: "var(--id-text)" }}>
                    {customerPhone}
                  </span>
                  <Copy content={customerPhone} variant="mini" />
                </div>
              ) : (
                <span style={{ color: "var(--id-text-muted)" }}>—</span>
              )}
            </div>
          </div>
        </div>
      </AdminPanel>

      {/* 2. Alamat Pengiriman & Alamat Tagihan */}
      <AdminPanel title="Alamat Pengiriman & Tagihan">
        <div className="flex flex-col gap-4 text-xs">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 font-semibold" style={{ color: "var(--id-heading)" }}>
              <span className="inline-flex" style={{ color: "var(--id-primary)" }}>
                <MapPin className="w-3.5 h-3.5" />
              </span>
              <span>Alamat Pengiriman</span>
            </div>
            {shippingAddr ? (
              <div
                className="rounded-lg border p-3 flex flex-col gap-1"
                style={{
                  borderColor: "var(--id-border)",
                  backgroundColor: "var(--id-surface-subtle)",
                }}
              >
                <p className="font-semibold" style={{ color: "var(--id-heading)" }}>
                  {shippingAddr.recipient}
                </p>
                {shippingAddr.phone ? (
                  <p className="font-mono text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                    {shippingAddr.phone}
                  </p>
                ) : null}
                {shippingAddr.lines.map((line, idx) => (
                  <p key={idx} className="leading-relaxed" style={{ color: "var(--id-text)" }}>
                    {line}
                  </p>
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--id-text-muted)" }}>Belum ada alamat pengiriman.</p>
            )}
          </div>

          <div
            className="pt-3 border-t flex flex-col gap-1"
            style={{ borderColor: "var(--id-border)" }}
          >
            <span className="font-semibold" style={{ color: "var(--id-heading)" }}>
              Alamat Tagihan
            </span>
            {billingAddr ? (
              <div
                className="rounded-lg border p-3 flex flex-col gap-1"
                style={{
                  borderColor: "var(--id-border)",
                  backgroundColor: "var(--id-surface-subtle)",
                }}
              >
                <p className="font-semibold" style={{ color: "var(--id-heading)" }}>
                  {billingAddr.recipient}
                </p>
                {billingAddr.phone ? (
                  <p className="font-mono text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                    {billingAddr.phone}
                  </p>
                ) : null}
                {billingAddr.lines.map((line, idx) => (
                  <p key={idx} className="leading-relaxed" style={{ color: "var(--id-text)" }}>
                    {line}
                  </p>
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--id-text-muted)" }}>Sama dengan alamat pengiriman.</p>
            )}
          </div>
        </div>
      </AdminPanel>

      {/* 3. Catatan Pesanan & Metadata Operasional */}
      <AdminPanel title="Catatan & Metadata Operasional">
        <div className="flex flex-col gap-3 text-xs">
          <div className="flex flex-col gap-1">
            <span style={{ color: "var(--id-text-muted)" }}>Catatan Pembeli</span>
            <p
              className="rounded-md border px-3 py-2 leading-relaxed"
              style={{
                borderColor: "var(--id-border)",
                backgroundColor: "var(--id-surface-subtle)",
                color: buyerNote ? "var(--id-text)" : "var(--id-text-muted)",
              }}
            >
              {buyerNote || "Tidak ada catatan dari pembeli."}
            </p>
          </div>

          {internalNote ? (
            <div className="flex flex-col gap-1">
              <span style={{ color: "var(--id-text-muted)" }}>Catatan Internal</span>
              <p
                className="rounded-md border px-3 py-2 leading-relaxed"
                style={{
                  borderColor: "var(--id-border)",
                  backgroundColor: "var(--id-surface-subtle)",
                  color: "var(--id-text)",
                }}
              >
                {internalNote}
              </p>
            </div>
          ) : null}

          <div
            className="pt-2 border-t flex flex-col gap-1.5"
            style={{ borderColor: "var(--id-border)" }}
          >
            {metaPairs.map((pair) => (
              <div key={pair.label} className="flex items-center justify-between gap-2 text-[11px]">
                <span style={{ color: "var(--id-text-muted)" }}>{pair.label}</span>
                <span
                  className="font-mono truncate max-w-[180px]"
                  style={{ color: "var(--id-text)" }}
                  title={pair.value}
                >
                  {pair.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </AdminPanel>

      {/* 4. Poin Dispo (existing operational card) */}
      {order.interdispo?.points &&
      (order.interdispo.points.earned || order.interdispo.points.redeemed > 0) ? (
        <AdminPanel title="Poin Dispo">
          <OrderPointsCard points={order.interdispo.points} />
        </AdminPanel>
      ) : null}

      {/* 5. Checklist Pengemasan Produk (QA) */}
      <AdminPanel
        title="Checklist Pengemasan Produk"
        actions={<AdminStatusBadge tone="info" label="Gudang Surabaya" />}
      >
        <div className="flex flex-col gap-3 text-xs">
          <div className="flex flex-col gap-2">
            {QA_PACKING_ITEMS.map((item) => {
              const checked = Boolean(checkedQa[item.id])
              return (
                <label
                  key={item.id}
                  className="flex items-center gap-2.5 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleQa(item.id)}
                    className="rounded accent-[#014ea2]"
                    style={{ borderColor: "var(--id-border)" }}
                  />
                  <span style={{ color: checked ? "var(--id-text)" : "var(--id-text-muted)" }}>
                    {item.label}
                  </span>
                </label>
              )
            })}
          </div>

          <div
            className="flex items-center justify-between rounded-lg border px-3 py-2 text-[11px]"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
            }}
          >
            <span style={{ color: "var(--id-text-muted)" }}>Status QA Steril</span>
            {isAllQaVerified ? (
              <span
                className="inline-flex items-center gap-1 font-semibold"
                style={{ color: "var(--id-teal)" }}
              >
                <CheckCircleSolid className="w-3.5 h-3.5" />
                {qaCompletedCount}/{QA_PACKING_ITEMS.length} Terverifikasi
              </span>
            ) : (
              <span className="font-semibold" style={{ color: "var(--tag-orange-text)" }}>
                {qaCompletedCount}/{QA_PACKING_ITEMS.length} Selesai
              </span>
            )}
          </div>

          <div
            className="flex items-center justify-between pt-2 border-t text-[11px]"
            style={{ borderColor: "var(--id-border)" }}
          >
            <span style={{ color: "var(--id-text-muted)" }}>Status Dispatch Kurir</span>
            <AdminStatusBadge tone={shippingMeta.tone} label={shippingMeta.label} />
          </div>
        </div>
      </AdminPanel>

      {/* 6. Notifikasi Email (existing operational card) */}
      {can("module.orders") ? (
        <OrderEmailNotificationCard
          orderId={order.id}
          paymentStatus={order.interdispo?.payment_status ?? order.paymentStatus}
          hasWaybill={Boolean(order.waybillId)}
        />
      ) : null}
    </div>
  )
}

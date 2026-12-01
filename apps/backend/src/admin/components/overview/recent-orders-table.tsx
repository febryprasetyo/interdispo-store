import { useMemo, useState } from "react"
import { ArrowUpRightOnBox, SearchIcon } from "../ui"
import type { OrderStatusVariant, RecentOrderRow } from "./types"

export interface RecentOrdersTableProps {
  orders: RecentOrderRow[]
  isPreview: boolean
}

const PAGE_SIZE = 5

function getStatusBadgeClasses(variant: OrderStatusVariant): string {
  switch (variant) {
    case "processing":
      return "bg-[#014ea2]/15 text-[var(--id-primary)] border-[#014ea2]/30"
    case "awaiting_payment":
      return "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
    case "shipping":
      return "bg-[#048987]/15 text-[var(--id-teal)] border-[#048987]/30"
    case "delivered":
      return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
    case "canceled":
      return "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30"
  }
}

/**
 * Filterable & paginated recent orders table for the overview dashboard.
 */
export function RecentOrdersTable({
  orders,
  isPreview,
}: RecentOrdersTableProps) {
  const [orderSearch, setOrderSearch] = useState("")
  const [orderStatusFilter, setOrderStatusFilter] = useState("all")
  const [orderCourierFilter, setOrderCourierFilter] = useState("all")
  const [ordersPage, setOrdersPage] = useState(1)

  const filteredOrders = useMemo(() => {
    const query = orderSearch.trim().toLowerCase()
    return orders.filter((order) => {
      if (
        orderStatusFilter !== "all" &&
        order.statusLabel !== orderStatusFilter
      ) {
        return false
      }
      if (
        orderCourierFilter !== "all" &&
        order.courierType !== orderCourierFilter
      ) {
        return false
      }
      if (
        query &&
        !(
          order.id.toLowerCase().includes(query) ||
          order.customer.toLowerCase().includes(query) ||
          order.product.toLowerCase().includes(query) ||
          order.akdRef.toLowerCase().includes(query)
        )
      ) {
        return false
      }
      return true
    })
  }, [orders, orderSearch, orderStatusFilter, orderCourierFilter])

  const totalOrderPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / PAGE_SIZE)
  )
  const safeOrdersPage = Math.min(ordersPage, totalOrderPages)

  const paginatedOrders = useMemo(() => {
    const start = (safeOrdersPage - 1) * PAGE_SIZE
    return filteredOrders.slice(start, start + PAGE_SIZE)
  }, [filteredOrders, safeOrdersPage])

  return (
    <section
      className="rounded-xl border shadow-sm overflow-hidden"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
      }}
    >
      <div
        className="p-4 border-b flex flex-wrap items-center justify-between gap-3"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h3
              className="text-sm font-bold"
              style={{ color: "var(--id-heading)" }}
            >
              Orderan Terbaru (Recent Orders)
            </h3>
            {isPreview ? (
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border"
                style={{
                  backgroundColor: "var(--id-tint)",
                  borderColor: "var(--id-border)",
                  color: "var(--id-primary)",
                }}
              >
                Mode Preview
              </span>
            ) : null}
          </div>
          <p className="text-xs" style={{ color: "var(--id-text-muted)" }}>
            Transaksi terbaru yang masuk dari Storefront B2C beserta status
            pembayaran &amp; pengiriman
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <SearchIcon className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => {
                setOrderSearch(e.target.value)
                setOrdersPage(1)
              }}
              placeholder="Cari no. order / pelanggan..."
              className="h-8 pl-8 pr-3 rounded-lg border text-xs focus:outline-none w-48 sm:w-56"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderColor: "var(--id-border)",
                color: "var(--id-text)",
              }}
            />
          </div>

          <select
            aria-label="Filter Status Pesanan"
            value={orderStatusFilter}
            onChange={(e) => {
              setOrderStatusFilter(e.target.value)
              setOrdersPage(1)
            }}
            className="h-8 px-2.5 rounded-lg border text-xs font-medium focus:outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            <option value="all">Status: Semua Status</option>
            <option value="Siap Dikemas">Status: Siap Dikemas</option>
            <option value="Menunggu Bayar">Status: Menunggu Bayar</option>
            <option value="Dalam Pengiriman">Status: Dalam Pengiriman</option>
            <option value="Selesai">Status: Selesai</option>
          </select>

          <select
            aria-label="Filter Kurir Pesanan"
            value={orderCourierFilter}
            onChange={(e) => {
              setOrderCourierFilter(e.target.value)
              setOrdersPage(1)
            }}
            className="h-8 px-2.5 rounded-lg border text-xs font-medium focus:outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            <option value="all">Kurir: Semua Kurir</option>
            <option value="Instant">Kurir Instan (Gojek/Grab)</option>
            <option value="Reguler">Kurir Reguler (JNE/SiCepat/J&amp;T)</option>
          </select>

          <a
            href="/app/orders"
            className="h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            style={{
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-primary)",
              color: "var(--id-primary)",
            }}
          >
            <span>Lihat Semua Pesanan</span>
            <ArrowUpRightOnBox className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr
              className="border-b"
              style={{
                backgroundColor: "var(--id-table-head)",
                borderColor: "var(--id-border)",
              }}
            >
              <th className="py-2.5 px-4">No. Pesanan &amp; Waktu</th>
              <th className="py-2.5 px-3">Pelanggan</th>
              <th className="py-2.5 px-3">Produk Medis</th>
              <th className="py-2.5 px-3">Metode Bayar</th>
              <th className="py-2.5 px-3">Kurir &amp; Resi</th>
              <th className="py-2.5 px-3">Total Bayar</th>
              <th className="py-2.5 px-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {paginatedOrders.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-8 text-center text-xs"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Tidak ada pesanan yang cocok dengan filter aktif.
                </td>
              </tr>
            ) : (
              paginatedOrders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b last:border-b-0 transition-colors"
                  style={{ borderColor: "var(--id-border)" }}
                >
                  <td className="py-3 px-4">
                    {order.href ? (
                      <a
                        href={order.href}
                        className="font-mono font-bold hover:underline"
                        style={{ color: "var(--id-primary)" }}
                      >
                        {order.id}
                      </a>
                    ) : (
                      <div
                        className="font-mono font-bold"
                        style={{ color: "var(--id-heading)" }}
                      >
                        {order.id}
                      </div>
                    )}
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {order.time}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div
                      className="font-semibold"
                      style={{ color: "var(--id-text)" }}
                    >
                      {order.customer}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {order.phone}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div
                      className="font-semibold"
                      style={{ color: "var(--id-text)" }}
                    >
                      {order.product}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {order.akdRef} • Gudang Pusat
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div
                      className="font-semibold"
                      style={{ color: "var(--id-text)" }}
                    >
                      {order.paymentMethod}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      Midtrans Core API
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div
                      className="font-semibold"
                      style={{ color: "var(--id-text)" }}
                    >
                      {order.courier}
                    </div>
                    <div
                      className="font-mono text-[11px]"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {order.awb}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div
                      className="font-mono font-bold tabular-nums"
                      style={{ color: "var(--id-heading)" }}
                    >
                      {order.total}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {order.statusVariant === "awaiting_payment"
                        ? "Menunggu"
                        : order.statusVariant === "canceled"
                          ? "Dibatalkan"
                          : "Lunas"}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${getStatusBadgeClasses(order.statusVariant)}`}
                    >
                      {order.statusLabel}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div
        className="px-4 py-3 border-t flex items-center justify-between text-xs"
        style={{
          borderColor: "var(--id-border)",
          backgroundColor: "var(--id-surface-subtle)",
          color: "var(--id-text-muted)",
        }}
      >
        <span>
          Menampilkan{" "}
          {filteredOrders.length === 0
            ? 0
            : (safeOrdersPage - 1) * PAGE_SIZE + 1}
          –{Math.min(safeOrdersPage * PAGE_SIZE, filteredOrders.length)} dari{" "}
          {filteredOrders.length} pesanan
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safeOrdersPage <= 1}
            onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}
            className="px-2.5 py-1 rounded border font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            style={{
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            Sebelumnya
          </button>
          <span className="font-mono px-2">
            {safeOrdersPage} / {totalOrderPages}
          </span>
          <button
            type="button"
            disabled={safeOrdersPage >= totalOrderPages}
            onClick={() =>
              setOrdersPage((p) => Math.min(totalOrderPages, p + 1))
            }
            className="px-2.5 py-1 rounded border font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            style={{
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            Berikutnya
          </button>
        </div>
      </div>
    </section>
  )
}

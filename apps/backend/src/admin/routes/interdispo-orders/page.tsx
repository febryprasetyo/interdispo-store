import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button } from "@medusajs/ui"
import { type ComponentType, useCallback, useEffect, useMemo, useState } from "react"
import {
  EMPTY_ORDER_COUNTS,
  type InterdispoOrderCounts,
  type InterdispoOrderItem,
  type InterdispoOrdersListResponse,
  isFailedPaymentStatus,
  type OrderPaymentSegment,
} from "../../components/orders/interdispo-orders-helpers"
import { OrderListPanel } from "../../components/orders/OrderListPanel"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  DocumentText,
  TruckFast,
} from "../../components/ui"
import { rbacFetch, useAdminAccess } from "../../lib/admin-access"
import { navigateAdmin } from "../../lib/admin-navigation"
import "../../styles/interdispo-admin.css"

const PAGE_LIMIT = 25

export const config = defineRouteConfig({
  label: "Daftar Pesanan",
  icon: DocumentText as ComponentType,
})

function InterdispoOrdersContent() {
  const { can } = useAdminAccess()
  const canManageShipping = can("module.shipping")
  const [orders, setOrders] = useState<InterdispoOrderItem[]>([])
  const [counts, setCounts] = useState<InterdispoOrderCounts>(EMPTY_ORDER_COUNTS)
  const [segment, setSegment] = useState<OrderPaymentSegment>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
      setOffset(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (debouncedQuery) {
        params.set("q", debouncedQuery)
      }
      if (segment === "paid" || segment === "pending") {
        params.set("payment_status", segment)
      }
      const qs = params.toString()
      const res = await rbacFetch(`/admin/orders/interdispo${qs ? `?${qs}` : ""}`)
      const data = (await res.json().catch(() => ({}))) as Partial<InterdispoOrdersListResponse> & {
        message?: string
      }
      if (!res.ok) {
        throw new Error(data.message ?? "Gagal memuat daftar pesanan.")
      }
      const rawOrders = Array.isArray(data.orders) ? data.orders : []
      const filteredOrders =
        segment === "failed"
          ? rawOrders.filter((order) => isFailedPaymentStatus(order.payment_status))
          : rawOrders

      setOrders(filteredOrders)
      setCounts(data.counts ?? EMPTY_ORDER_COUNTS)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar pesanan.")
    } finally {
      setLoading(false)
    }
  }, [debouncedQuery, segment])

  useEffect(() => {
    void fetchOrders()
  }, [fetchOrders])

  const paginatedOrders = useMemo(
    () => orders.slice(offset, offset + PAGE_LIMIT),
    [orders, offset]
  )

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Total Pesanan",
        value: counts.all,
        sub: "Seluruh pesanan toko",
        icon: <DocumentText className="w-4 h-4" />,
      },
      {
        label: "Pembayaran Lunas",
        value: counts.paid,
        sub: "Pembayaran terkonfirmasi",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Menunggu Bayar",
        value: counts.pending,
        sub: "Menunggu penyelesaian pelanggan",
        icon: <ClockSolid className="w-4 h-4" />,
      },
      {
        label: "Perlu Dikirim",
        value: counts.awaiting_shipment,
        sub: `${counts.shipped} dalam pengiriman / terkirim`,
        icon: <TruckFast className="w-4 h-4" />,
      },
    ],
    [counts]
  )

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title="Daftar Pesanan"
        subtitle="Pantau transaksi masuk, status pembayaran, dan ringkasan progres pesanan."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canManageShipping ? (
              <Button
                variant="secondary"
                size="small"
                onClick={() => navigateAdmin("/app/shipping")}
              >
                <TruckFast className="w-4 h-4" />
                Kelola Pengiriman
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="small"
              isLoading={loading}
              onClick={() => void fetchOrders()}
            >
              <ArrowPath className="w-4 h-4" />
              Muat Ulang
            </Button>
          </div>
        }
      />

      {error ? (
        <AdminFeedbackBanner
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      ) : null}

      <AdminKpiStrip
        items={kpiItems}
        loading={loading && orders.length === 0}
        columns={4}
      />

      <OrderListPanel
        orders={paginatedOrders}
        total={orders.length}
        offset={offset}
        limit={PAGE_LIMIT}
        loading={loading}
        segment={segment}
        searchQuery={searchQuery}
        canManageShipping={canManageShipping}
        onSearchChange={setSearchQuery}
        onSegmentChange={(next) => {
          setSegment(next)
          setOffset(0)
        }}
        onOffsetChange={setOffset}
      />
    </div>
  )
}

export default function InterdispoOrdersPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.orders">
      <InterdispoOrdersContent />
    </RoutePermissionGuard>
  )
}

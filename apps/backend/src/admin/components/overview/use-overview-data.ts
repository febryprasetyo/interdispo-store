import { useEffect, useMemo, useState } from "react"
import { formatRupiah } from "../../lib/format"
import { PREVIEW_RECENT_ORDERS } from "./mock-data"
import type {
  AdminInventoryItem,
  AdminOrder,
  AdminUser,
  OperationalQueueItem,
  OrderStatusVariant,
  RecentOrderRow,
} from "./types"

function formatWibOrderTime(iso?: string): string {
  if (!iso) return "Baru saja"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "Baru saja"
  const timeStr = date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  })
  const dateStr = date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Jakarta",
  })
  return `${timeStr} WIB • ${dateStr}`
}

function mapAdminOrderToRow(order: AdminOrder): RecentOrderRow {
  const first = order.shipping_address?.first_name?.trim() || ""
  const last = order.shipping_address?.last_name?.trim() || ""
  const customer = `${first} ${last}`.trim() || order.email || "Pelanggan Interdispo"
  const phone =
    order.shipping_address?.phone ||
    order.shipping_address?.city ||
    order.email ||
    "Pelanggan Terdaftar"

  const items = Array.isArray(order.items) ? order.items : []
  const firstItemTitle = items[0]?.title || "Produk Medis Interdispo"
  const firstItemQty = items[0]?.quantity ?? 1
  const extraCount = items.length > 1 ? ` + ${items.length - 1} item` : ""
  const product = `${firstItemTitle} (${firstItemQty}x)${extraCount}`

  const courierName = order.shipping_methods?.[0]?.name || "Biteship Reguler"
  const isInstant = /instant|gojek|grab|sameday/i.test(courierName)

  let statusLabel: RecentOrderRow["statusLabel"] = "Siap Dikemas"
  let statusVariant: OrderStatusVariant = "processing"

  if (order.status === "canceled") {
    statusLabel = "Dibatalkan"
    statusVariant = "canceled"
  } else if (
    order.payment_status === "not_paid" ||
    order.payment_status === "awaiting" ||
    order.payment_status === "requires_action"
  ) {
    statusLabel = "Menunggu Bayar"
    statusVariant = "awaiting_payment"
  } else if (order.fulfillment_status === "delivered") {
    statusLabel = "Selesai"
    statusVariant = "delivered"
  } else if (
    order.fulfillment_status === "shipped" ||
    order.fulfillment_status === "partially_shipped"
  ) {
    statusLabel = "Dalam Pengiriman"
    statusVariant = "shipping"
  }

  return {
    id: order.display_id ? `#${order.display_id}` : order.id.slice(-10).toUpperCase(),
    href: `/app/orders/${order.id}`,
    time: formatWibOrderTime(order.created_at),
    customer,
    phone,
    product,
    akdRef: items[0]?.variant_sku || "Alat Kesehatan Terverifikasi",
    paymentMethod: "Midtrans Core API",
    courier: courierName,
    awb:
      statusVariant === "awaiting_payment"
        ? "Menunggu Lunas"
        : `BT-${order.id.slice(-6).toUpperCase()}`,
    courierType: isInstant ? "Instant" : "Reguler",
    total: formatRupiah(Number(order.total ?? 0)),
    statusLabel,
    statusVariant,
  }
}

function countCriticalInventory(items: AdminInventoryItem[]): number {
  let critical = 0
  for (const item of items) {
    let totalQty = 0
    if (Array.isArray(item.location_levels) && item.location_levels.length > 0) {
      totalQty = item.location_levels.reduce((sum, lvl) => {
        const qty =
          typeof lvl.available_quantity === "number"
            ? lvl.available_quantity
            : typeof lvl.stocked_quantity === "number"
              ? lvl.stocked_quantity - (lvl.reserved_quantity ?? 0)
              : 0
        return sum + qty
      }, 0)
    } else if (typeof item.stocked_quantity === "number") {
      totalQty = item.stocked_quantity
    }
    if (totalQty < 20) {
      critical += 1
    }
  }
  return critical
}

/**
 * Manage live WIB clock, Medusa operational fetches, and operational queue items.
 */
export function useOverviewData() {
  const [currentTime, setCurrentTime] = useState("")
  const [operatorName, setOperatorName] = useState("Tim Operasional")
  const [lowStockCount, setLowStockCount] = useState<number | null>(null)
  const [liveOrders, setLiveOrders] = useState<RecentOrderRow[]>([])
  const [ordersLoaded, setOrdersLoaded] = useState(false)

  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      setCurrentTime(
        now.toLocaleDateString("id-ID", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Jakarta",
        }) + " WIB"
      )
    }
    updateTime()
    const timer = setInterval(updateTime, 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let active = true

    async function fetchOperationalData() {
      const [ordersResult, inventoryResult, userResult] =
        await Promise.allSettled([
          fetch("/admin/orders?limit=25", { credentials: "include" }),
          fetch("/admin/inventory-items?limit=100", { credentials: "include" }),
          fetch("/admin/users/me", { credentials: "include" }),
        ])

      if (ordersResult.status === "fulfilled" && ordersResult.value.ok) {
        try {
          const data = (await ordersResult.value.json()) as { orders?: AdminOrder[] }
          const orders = Array.isArray(data.orders) ? data.orders : []
          const sorted = [...orders].sort((a, b) => {
            const tA = a.created_at ? new Date(a.created_at).getTime() : 0
            const tB = b.created_at ? new Date(b.created_at).getTime() : 0
            return tB - tA
          })
          if (active) setLiveOrders(sorted.map(mapAdminOrderToRow))
        } catch {
          // Graceful fallback to preview dataset
        }
      }
      if (active) setOrdersLoaded(true)

      if (inventoryResult.status === "fulfilled" && inventoryResult.value.ok) {
        try {
          const data = (await inventoryResult.value.json()) as {
            inventory_items?: AdminInventoryItem[]
          }
          const items = Array.isArray(data.inventory_items) ? data.inventory_items : []
          if (active) setLowStockCount(countCriticalInventory(items))
        } catch {
          if (active) setLowStockCount(0)
        }
      } else if (active) {
        setLowStockCount(0)
      }

      if (userResult.status === "fulfilled" && userResult.value.ok) {
        try {
          const data = (await userResult.value.json()) as { user?: AdminUser }
          const user = data.user
          if (user) {
            const fullName = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim()
            if (active && (fullName || user.email)) {
              setOperatorName(fullName || user.email || "Tim Operasional")
            }
          }
        } catch {
          // Keep default operator name
        }
      }
    }

    void fetchOperationalData()
    return () => {
      active = false
    }
  }, [])

  const operationalQueues: OperationalQueueItem[] = useMemo(
    () => [
      {
        key: "instant",
        title: "Siap Dikemas — Kurir Instan",
        subtitle: "Gojek / Grab Instant (SLA <30 mnt)",
        badgeText: "12 Order",
        accent: "primary",
        highlighted: true,
      },
      {
        key: "regular",
        title: "Siap Dikemas — Kurir Reguler",
        subtitle: "JNE, SiCepat, J&T, Pos Indonesia",
        badgeText: "148 Order",
        accent: "primary",
      },
      {
        key: "awaiting",
        title: "Menunggu Pembayaran (VA / QRIS)",
        subtitle: "132 unit stok ter-reserve aktif",
        badgeText: "48 Order",
        accent: "muted",
      },
      {
        key: "transit",
        title: "Sedang Dikirim (In Transit)",
        subtitle: "Nomor resi Biteship aktif dilacak",
        badgeText: "412 Order",
        accent: "teal",
      },
      {
        key: "restock",
        title: "Stok Produk Perlu Restock",
        subtitle: "Tersedia <20 unit di Gudang Pusat (Live Inventaris)",
        badgeText: lowStockCount === null ? "..." : `${lowStockCount} SKU`,
        accent: lowStockCount && lowStockCount > 0 ? "warning" : "teal",
        highlighted: true,
        isLive: true,
      },
    ],
    [lowStockCount]
  )

  const isPreviewOrders = ordersLoaded && liveOrders.length === 0
  const sourceOrders = liveOrders.length > 0 ? liveOrders : PREVIEW_RECENT_ORDERS

  return {
    currentTime,
    operatorName,
    operationalQueues,
    sourceOrders,
    isPreviewOrders,
  }
}

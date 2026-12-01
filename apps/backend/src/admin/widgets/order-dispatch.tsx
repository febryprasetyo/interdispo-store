import { defineWidgetConfig } from "@medusajs/admin-sdk"
import {
  ArchiveBox,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  TruckFast,
} from "@medusajs/icons"
import { ComponentType, SVGProps, useState } from "react"

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>

const ArchiveBoxIcon = ArchiveBox as unknown as IconComponent
const ArrowUpRightOnBoxIcon = ArrowUpRightOnBox as unknown as IconComponent
const CheckCircleSolidIcon = CheckCircleSolid as unknown as IconComponent
const TruckFastIcon = TruckFast as unknown as IconComponent

interface FulfillmentLabel {
  tracking_number?: string | null
  tracking_url?: string | null
}

interface OrderFulfillment {
  labels?: FulfillmentLabel[] | null
}

interface OrderShippingMethod {
  name?: string | null
}

interface OrderDispatchData {
  fulfillment_status?: string | null
  shipping_methods?: OrderShippingMethod[] | null
  fulfillments?: OrderFulfillment[] | null
  metadata?: {
    biteship_courier?: string
    biteship_waybill?: string
    biteship_tracking_url?: string
  } | null
}

interface ChecklistItem {
  id: string
  label: string
}

const QA_CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: "lot_expiry",
    label: "Verifikasi Lot / Batch & Expired Date",
  },
  {
    id: "sterile_seal",
    label: "Segel primer kemasan steril utuh",
  },
  {
    id: "outer_box",
    label: "Dus luar tahan tekanan & stiker Fragile",
  },
]

function resolveDispatchStatus(fulfillmentStatus?: string | null): {
  label: string
  badgeClass: string
} {
  switch (fulfillmentStatus) {
    case "delivered":
      return {
        label: "Terkirim",
        badgeClass:
          "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
      }
    case "shipped":
    case "partially_shipped":
      return {
        label: "Dalam Pengiriman",
        badgeClass:
          "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25",
      }
    case "fulfilled":
    case "partially_fulfilled":
      return {
        label: "Siap Pickup Kurir",
        badgeClass:
          "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
      }
    case "canceled":
      return {
        label: "Dibatalkan",
        badgeClass:
          "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/25",
      }
    default:
      return {
        label: "Menunggu Pickup",
        badgeClass:
          "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
      }
  }
}

export const config = defineWidgetConfig({
  zone: "order.details.side.before",
})

export default function OrderDispatchWidget({
  data,
}: {
  data?: OrderDispatchData
}) {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    lot_expiry: true,
    sterile_seal: true,
    outer_box: true,
  })

  const toggleItem = (id: string) => {
    setCheckedItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  const completedCount = QA_CHECKLIST_ITEMS.filter(
    (item) => checkedItems[item.id]
  ).length
  const isAllVerified = completedCount === QA_CHECKLIST_ITEMS.length

  const dispatchStatus = resolveDispatchStatus(data?.fulfillment_status)
  const firstLabel = data?.fulfillments?.[0]?.labels?.[0]
  const trackingNumber =
    firstLabel?.tracking_number || data?.metadata?.biteship_waybill || null
  const trackingUrl =
    firstLabel?.tracking_url || data?.metadata?.biteship_tracking_url || null
  const courierName =
    data?.metadata?.biteship_courier ||
    data?.shipping_methods?.[0]?.name ||
    "Biteship Standard (Origin Surabaya)"

  return (
    <div
      className="rounded-xl border p-5 shadow-sm space-y-4"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
        color: "var(--id-text)",
      }}
    >
      <div
        className="flex items-center justify-between pb-3 border-b"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div className="flex items-center gap-2">
          <ArchiveBoxIcon
            className="w-5 h-5"
            style={{ color: "var(--id-primary)" }}
          />
          <h3
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--id-heading)" }}
          >
            Checklist Pengemasan Produk
          </h3>
        </div>
        <span
          className="text-[10px] font-bold px-2 py-0.5 rounded border text-blue-700 dark:text-blue-300 border-blue-500/25"
          style={{ backgroundColor: "var(--id-tint)" }}
        >
          Gudang Sby
        </span>
      </div>

      <div className="space-y-2.5 text-xs">
        {QA_CHECKLIST_ITEMS.map((item) => {
          const isChecked = Boolean(checkedItems[item.id])
          return (
            <label
              key={item.id}
              className="flex items-center gap-2.5 cursor-pointer select-none"
              style={{ color: "var(--id-text)" }}
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => toggleItem(item.id)}
                className="rounded accent-[#014ea2] focus:ring-[#09ace2]"
                style={{ borderColor: "var(--id-border)" }}
              />
              <span
                style={{
                  color: isChecked ? "var(--id-text)" : "var(--id-text-muted)",
                }}
              >
                {item.label}
              </span>
            </label>
          )
        })}
      </div>

      <div
        className="flex items-center justify-between text-[11px] px-3 py-2 rounded-lg border"
        style={{
          backgroundColor: "var(--id-surface-subtle)",
          borderColor: "var(--id-border)",
        }}
      >
        <span className="font-medium" style={{ color: "var(--id-text-muted)" }}>
          Status QA Steril
        </span>
        {isAllVerified ? (
          <span
            className="inline-flex items-center gap-1 font-semibold"
            style={{ color: "var(--id-teal)" }}
          >
            <CheckCircleSolidIcon className="w-3.5 h-3.5" />
            {completedCount}/{QA_CHECKLIST_ITEMS.length} Terverifikasi
          </span>
        ) : (
          <span className="font-semibold text-amber-700 dark:text-amber-400">
            {completedCount}/{QA_CHECKLIST_ITEMS.length} Selesai
          </span>
        )}
      </div>

      <div
        className="pt-3 border-t space-y-2 text-xs"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div className="flex items-center justify-between">
          <div
            className="flex items-center gap-1.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            <TruckFastIcon
              className="w-3.5 h-3.5"
              style={{ color: "var(--id-primary)" }}
            />
            <span>Biteship Integrasi:</span>
          </div>
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${dispatchStatus.badgeClass}`}
          >
            {dispatchStatus.label}
          </span>
        </div>

        <div
          className="flex items-center justify-between text-[11px]"
          style={{ color: "var(--id-text-muted)" }}
        >
          <span>Layanan Ekspedisi</span>
          <span
            className="font-medium truncate max-w-[180px]"
            style={{ color: "var(--id-text)" }}
          >
            {courierName}
          </span>
        </div>

        {trackingNumber && (
          <div
            className="flex items-center justify-between text-[11px]"
            style={{ color: "var(--id-text-muted)" }}
          >
            <span>Nomor Resi</span>
            <span
              className="font-mono font-semibold"
              style={{ color: "var(--id-text)" }}
            >
              {trackingNumber}
            </span>
          </div>
        )}

        {trackingUrl && (
          <div className="pt-1">
            <a
              href={trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#014ea2] dark:text-[#60a5fa] hover:underline"
            >
              <span>Lacak Pengiriman</span>
              <ArrowUpRightOnBoxIcon className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

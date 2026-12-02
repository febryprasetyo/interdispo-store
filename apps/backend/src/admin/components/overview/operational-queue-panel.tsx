import type {
  AdminOverviewLowStockItem,
  OperationalQueueItem,
} from "./types"

export interface OperationalQueuePanelProps {
  queues: OperationalQueueItem[]
  lowStockItems?: AdminOverviewLowStockItem[]
  lowStockThreshold?: number
}

function getQueueAccentColor(accent: OperationalQueueItem["accent"]): string {
  switch (accent) {
    case "primary":
      return "var(--id-primary)"
    case "teal":
      return "var(--id-teal)"
    case "warning":
      return "#d97706"
    case "muted":
    default:
      return "var(--id-text-muted)"
  }
}

/**
 * Operational fulfillment & low-stock queue card on the overview dashboard.
 */
export function OperationalQueuePanel({
  queues,
  lowStockItems = [],
  lowStockThreshold = 10,
}: OperationalQueuePanelProps) {
  return (
    <div
      className="col-span-12 xl:col-span-4 rounded-xl border shadow-sm flex flex-col"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
      }}
    >
      <div
        className="p-4 border-b flex items-center justify-between gap-2"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div>
          <h3
            className="text-sm font-bold"
            style={{ color: "var(--id-heading)" }}
          >
            Status Operasional Pesanan
          </h3>
          <p
            className="text-xs mt-0.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            Antrean pesanan dan stok di gudang pusat
          </p>
        </div>
        <span
          className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-heading)",
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: "var(--id-teal)" }}
          />
          Real-time
        </span>
      </div>

      <div className="p-4 space-y-2.5 flex-1">
        {queues.map((queue) => (
          <div
            key={queue.key}
            className="flex items-center justify-between gap-2 p-2.5 rounded-lg border"
            style={{
              backgroundColor: queue.highlighted
                ? "var(--id-tint)"
                : "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
            }}
          >
            <div className="min-w-0 pr-2">
              <div
                className="text-xs font-semibold flex items-center gap-1.5"
                style={{ color: "var(--id-text)" }}
              >
                <span className="truncate">{queue.title}</span>
              </div>
              <div
                className="text-[11px] truncate mt-0.5"
                style={{ color: "var(--id-text-muted)" }}
              >
                {queue.subtitle}
              </div>
            </div>
            <span
              className="px-2.5 py-1 rounded-md border font-mono text-xs font-bold tabular-nums shrink-0"
              style={{
                backgroundColor: "var(--id-surface)",
                borderColor: "var(--id-border)",
                color: getQueueAccentColor(queue.accent),
              }}
            >
              {queue.badgeText}
            </span>
          </div>
        ))}

        {lowStockItems.length > 0 ? (
          <div
            className="mt-2 pt-2.5 border-t space-y-1.5"
            style={{ borderColor: "var(--id-border)" }}
          >
            <div
              className="text-[10px] font-mono font-bold uppercase"
              style={{ color: "var(--id-text-muted)" }}
            >
              SKU Kritis (&le; {lowStockThreshold} unit)
            </div>
            {lowStockItems.slice(0, 3).map((item) => (
              <div
                key={item.variantId}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span
                  className="truncate"
                  style={{ color: "var(--id-text)" }}
                >
                  {item.title}
                </span>
                <span
                  className="font-mono font-bold shrink-0"
                  style={{ color: "#d97706" }}
                >
                  {item.availableQuantity} unit
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

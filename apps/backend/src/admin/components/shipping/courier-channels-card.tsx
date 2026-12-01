import type { CourierChannel } from "./types"

export interface CourierChannelsCardProps {
  channels: CourierChannel[]
}

export function CourierChannelsCard({ channels }: CourierChannelsCardProps) {
  return (
    <div
      className="w-full rounded-xl p-5 flex flex-col gap-3"
      style={{
        backgroundColor: "var(--id-surface)",
        border: "1px solid var(--id-border)",
      }}
    >
      <div className="flex items-center justify-between">
        <div>
          <h2
            className="text-sm font-bold"
            style={{ color: "var(--id-heading)" }}
          >
            Layanan Kurir Aktif (Gudang Pusat Surabaya • 60111)
          </h2>
          <p
            className="text-xs mt-0.5"
            style={{ color: "var(--id-text-muted)" }}
          >
            Tarif ongkir dihitung otomatis melalui Biteship API berdasarkan berat aktual &amp; volumetrik kemasan produk medis.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {channels.map((courier) => (
          <div
            key={courier.name}
            className="rounded-lg p-3 flex flex-col gap-1"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-bold"
                style={{ color: "var(--id-heading)" }}
              >
                {courier.name}
              </span>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  courier.active ? "bg-emerald-500" : "bg-slate-400"
                }`}
              />
            </div>
            <span
              className="text-[11px]"
              style={{ color: "var(--id-text-muted)" }}
            >
              {courier.type}
            </span>
            <span
              className="text-[11px] font-mono mt-1"
              style={{ color: "var(--id-teal)" }}
            >
              SLA: {courier.sla}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

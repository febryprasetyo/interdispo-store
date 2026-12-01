import { formatRupiah } from "../../lib/format"
import { MagnifyingGlass, MediaPlay } from "../ui"
import {
  getReturnStatusBadge,
  RETURN_STATUS_TABS,
  type ReturnClaim,
  type ReturnStatus,
} from "./types"

export interface ReturnsQueueTableProps {
  claims: ReturnClaim[]
  statusFilter: "all" | ReturnStatus
  onStatusFilterChange: (status: "all" | ReturnStatus) => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  selectedClaimId: string | null
  onSelectClaim: (claimId: string) => void
}

export function ReturnsQueueTable({
  claims,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  selectedClaimId,
  onSelectClaim,
}: ReturnsQueueTableProps) {
  return (
    <div
      className="xl:col-span-2 rounded-xl overflow-hidden flex flex-col"
      style={{
        backgroundColor: "var(--id-surface)",
        border: "1px solid var(--id-border)",
      }}
    >
      <div
        className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
        style={{ borderBottom: "1px solid var(--id-border)" }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {RETURN_STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStatusFilterChange(tab.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: active
                    ? "var(--id-primary)"
                    : "var(--id-surface-subtle)",
                  color: active ? "#ffffff" : "var(--id-text)",
                  border: `1px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
                }}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            border: "1px solid var(--id-border)",
          }}
        >
          <MagnifyingGlass className="w-3.5 h-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Cari RMA, pesanan, SKU..."
            className="bg-transparent text-xs outline-none w-44"
            style={{ color: "var(--id-text)" }}
          />
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--id-border)" }}>
              <th className="py-3 px-4">ID Klaim</th>
              <th className="py-3 px-4">Fasilitas Kesehatan &amp; Item</th>
              <th className="py-3 px-4">Bukti Video</th>
              <th className="py-3 px-4">Nilai Klaim</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {claims.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-10 text-center text-sm"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Tidak ada klaim retur yang sesuai filter.
                </td>
              </tr>
            ) : (
              claims.map((claim) => {
                const badge = getReturnStatusBadge(claim.status)
                const isSelected = claim.id === selectedClaimId
                return (
                  <tr
                    key={claim.id}
                    onClick={() => onSelectClaim(claim.id)}
                    className="cursor-pointer"
                    style={{
                      borderBottom: "1px solid var(--id-border)",
                      backgroundColor: isSelected
                        ? "var(--id-tint)"
                        : "transparent",
                    }}
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div
                        className="font-mono text-xs font-bold"
                        style={{ color: "var(--id-heading)" }}
                      >
                        {claim.id}
                      </div>
                      <div
                        className="font-mono text-[11px] mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        {claim.orderNumber}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div
                        className="text-xs font-semibold"
                        style={{ color: "var(--id-text)" }}
                      >
                        {claim.customerName}
                      </div>
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        {claim.itemSummary}
                      </div>
                      <div
                        className="text-[11px] mt-1 font-mono"
                        style={{ color: "var(--id-teal)" }}
                      >
                        {claim.sku} • {claim.batchNumber}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      {claim.hasUnboxingVideo ? (
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-semibold"
                          style={{
                            backgroundColor: "rgba(4, 137, 135, 0.14)",
                            color: "var(--id-teal)",
                          }}
                        >
                          <MediaPlay className="w-3 h-3" />
                          Video ({claim.videoDuration})
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center px-2 py-1 rounded-md text-[11px] font-semibold"
                          style={{
                            backgroundColor: "rgba(220, 38, 38, 0.12)",
                            color: "#dc2626",
                          }}
                        >
                          Tidak Ada Video
                        </span>
                      )}
                    </td>
                    <td
                      className="py-3.5 px-4 align-top font-mono text-xs font-semibold"
                      style={{ color: "var(--id-text)" }}
                    >
                      {formatRupiah(claim.claimAmountIdr)}
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <span
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold"
                        style={{
                          backgroundColor: badge.bg,
                          border: `1px solid ${badge.border}`,
                          color: badge.color,
                        }}
                      >
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

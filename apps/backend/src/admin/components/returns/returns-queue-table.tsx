import { formatDateId, formatRupiah } from "../../lib/format"
import { MagnifyingGlass, MediaPlay } from "../ui"
import {
  formatReturnItemsSummary,
  getReturnStatusBadge,
  RETURN_STATUS_TABS,
  type ReturnClaimRecord,
  type ReturnClaimStatus,
} from "./types"

export interface ReturnsQueueTableProps {
  claims: ReturnClaimRecord[]
  loading?: boolean
  statusFilter: "all" | ReturnClaimStatus
  onStatusFilterChange: (status: "all" | ReturnClaimStatus) => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  selectedClaimId: string | null
  onSelectClaim: (claimId: string) => void
  onOpenVideoPreview?: (claim: ReturnClaimRecord) => void
}

/**
 * Filterable queue table of customer return & refund claims.
 */
export function ReturnsQueueTable({
  claims,
  loading = false,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  selectedClaimId,
  onSelectClaim,
  onOpenVideoPreview,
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
                className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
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
          <MagnifyingGlass className="w-3.5 h-3.5 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Cari no. pesanan, pelanggan, atau SKU..."
            className="bg-transparent text-xs outline-none w-48"
            style={{ color: "var(--id-text)" }}
          />
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              style={{
                borderBottom: "1px solid var(--id-border)",
                backgroundColor: "var(--id-table-head)",
              }}
            >
              <th className="py-3 px-4 text-xs font-semibold">ID Klaim</th>
              <th className="py-3 px-4 text-xs font-semibold">
                Pelanggan &amp; Item
              </th>
              <th className="py-3 px-4 text-xs font-semibold">Bukti Video</th>
              <th className="py-3 px-4 text-xs font-semibold">Nilai Refund</th>
              <th className="py-3 px-4 text-xs font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && claims.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-10 text-center text-sm"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Memuat daftar klaim retur...
                </td>
              </tr>
            ) : claims.length === 0 ? (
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
                const firstSku = claim.items[0]?.sku || "—"
                const firstBatch = claim.items[0]?.batch_number
                const hasVideo = Boolean(claim.unboxing_video_url?.trim())

                return (
                  <tr
                    key={claim.id}
                    onClick={() => onSelectClaim(claim.id)}
                    className="cursor-pointer transition-colors"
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
                        {claim.display_id}
                      </div>
                      <div
                        className="font-mono text-[11px] mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        {claim.id.slice(0, 12)}
                      </div>
                      <div
                        className="text-[11px] mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        {formatDateId(claim.created_at)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div
                        className="text-xs font-semibold"
                        style={{ color: "var(--id-text)" }}
                      >
                        {claim.customer_name}
                      </div>
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: "var(--id-text-muted)" }}
                      >
                        {formatReturnItemsSummary(claim.items)}
                      </div>
                      <div
                        className="text-[11px] mt-1 font-mono"
                        style={{ color: "var(--id-teal)" }}
                      >
                        {firstSku}
                        {firstBatch ? ` • ${firstBatch}` : ""}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      {hasVideo ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectClaim(claim.id)
                            onOpenVideoPreview?.(claim)
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer"
                          style={{
                            backgroundColor: "var(--id-badge-teal-bg)",
                            border: "1px solid var(--id-badge-teal-border)",
                            color: "var(--id-teal)",
                          }}
                        >
                          <MediaPlay className="w-3 h-3" />
                          Putar Video
                        </button>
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
                      className="py-3.5 px-4 align-top font-mono text-xs font-semibold tabular-nums"
                      style={{ color: "var(--id-text)" }}
                    >
                      {formatRupiah(claim.refund_amount)}
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <span
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap"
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

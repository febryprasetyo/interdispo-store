import { MagnifyingGlass } from "../ui"
import {
  OPNAME_FILTER_TABS,
  type OpnameFilterMode,
  type OpnameRow,
} from "./types"

export interface OpnameAuditTableProps {
  rows: OpnameRow[]
  loading: boolean
  physicalCounts: Record<string, string>
  onPhysicalCountChange: (id: string, value: string) => void
  filterMode: OpnameFilterMode
  onFilterModeChange: (mode: OpnameFilterMode) => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  onAutoFillMatches: () => void
  onResetInputs: () => void
  canAdjustInventory?: boolean
}

export function OpnameAuditTable({
  rows,
  loading,
  physicalCounts,
  onPhysicalCountChange,
  filterMode,
  onFilterModeChange,
  searchQuery,
  onSearchQueryChange,
  onAutoFillMatches,
  onResetInputs,
  canAdjustInventory = true,
}: OpnameAuditTableProps) {
  return (
    <div
      className="w-full rounded-xl overflow-hidden"
      style={{
        backgroundColor: "var(--id-surface)",
        border: "1px solid var(--id-border)",
      }}
    >
      <div
        className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
        style={{ borderBottom: "1px solid var(--id-border)" }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {OPNAME_FILTER_TABS.map((tab) => {
            const active = filterMode === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterModeChange(tab.id)}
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canAdjustInventory}
            title={
              !canAdjustInventory
                ? "Perlu izin “Sesuaikan Stok Fisik & Simpan Opname”"
                : undefined
            }
            onClick={onAutoFillMatches}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            Isi Sesuai Stok Sistem
          </button>
          <button
            type="button"
            onClick={onResetInputs}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text-muted)",
            }}
          >
            Kosongkan Isian
          </button>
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
              placeholder="Cari SKU atau nama item..."
              className="bg-transparent text-xs outline-none w-48"
              style={{ color: "var(--id-text)" }}
            />
          </div>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--id-border)" }}>
              <th className="py-3 px-4">SKU</th>
              <th className="py-3 px-4">Item Produk</th>
              <th className="py-3 px-4 text-right">Stok Sistem</th>
              <th className="py-3 px-4 text-right">Reservasi</th>
              <th className="py-3 px-4 text-right">Tersedia</th>
              <th className="py-3 px-4">Stok Fisik (Audit)</th>
              <th className="py-3 px-4">Selisih &amp; Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-sm"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Memuat data stok Gudang Pusat Surabaya...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-sm"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Tidak ada item inventaris yang cocok dengan filter.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const raw = physicalCounts[row.id] ?? ""
                const hasInput =
                  raw.trim() !== "" && Number.isFinite(Number(raw))
                const variance = hasInput ? Number(raw) - row.stocked : null

                return (
                  <tr
                    key={row.id}
                    style={{ borderBottom: "1px solid var(--id-border)" }}
                  >
                    <td
                      className="py-3 px-4 font-mono text-xs font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      {row.sku}
                    </td>
                    <td
                      className="py-3 px-4 text-xs font-medium"
                      style={{ color: "var(--id-text)" }}
                    >
                      {row.title}
                    </td>
                    <td
                      className="py-3 px-4 text-right font-mono text-xs font-semibold"
                      style={{ color: "var(--id-text)" }}
                    >
                      {row.stocked}
                    </td>
                    <td
                      className="py-3 px-4 text-right font-mono text-xs"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {row.reserved}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold">
                      <span
                        style={{
                          color:
                            row.available < 20 ? "#d97706" : "var(--id-teal)",
                        }}
                      >
                        {row.available}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min={0}
                        disabled={!canAdjustInventory}
                        title={
                          !canAdjustInventory
                            ? "Perlu izin “Sesuaikan Stok Fisik & Simpan Opname”"
                            : undefined
                        }
                        value={raw}
                        onChange={(e) =>
                          onPhysicalCountChange(row.id, e.target.value)
                        }
                        placeholder={String(row.stocked)}
                        className="w-24 px-2.5 py-1.5 rounded-lg font-mono text-xs outline-none disabled:opacity-45 disabled:cursor-not-allowed"
                        style={{
                          backgroundColor: "var(--id-surface-subtle)",
                          border: "1px solid var(--id-border)",
                          color: "var(--id-text)",
                        }}
                      />
                    </td>
                    <td className="py-3 px-4">
                      {variance === null ? (
                        <span
                          className="text-xs"
                          style={{ color: "var(--id-text-muted)" }}
                        >
                          Belum dihitung
                        </span>
                      ) : variance === 0 ? (
                        <span
                          className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold"
                          style={{
                            backgroundColor: "rgba(16, 185, 129, 0.14)",
                            color: "#059669",
                          }}
                        >
                          Sesuai (0)
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center px-2.5 py-1 rounded-md font-mono text-[11px] font-semibold"
                          style={{
                            backgroundColor:
                              variance < 0
                                ? "rgba(220, 38, 38, 0.14)"
                                : "rgba(217, 119, 6, 0.14)",
                            color: variance < 0 ? "#dc2626" : "#d97706",
                          }}
                        >
                          {variance > 0 ? `+${variance}` : String(variance)} unit
                        </span>
                      )}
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

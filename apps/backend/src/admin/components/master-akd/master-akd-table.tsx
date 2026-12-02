import { formatDateId, getStatusToneStyle, isDateExpired } from "../../lib/format"
import { MagnifyingGlass, PencilSquare, Trash } from "../ui"
import type {
  MasterAkdJenisFilter,
  MasterAkdRecord,
  MasterAkdStatusFilter,
} from "./types"

export interface MasterAkdTableProps {
  items: MasterAkdRecord[]
  filteredItems: MasterAkdRecord[]
  loading: boolean
  error: string | null
  searchQuery: string
  onSearchChange: (value: string) => void
  jenisFilter: MasterAkdJenisFilter
  onJenisFilterChange: (value: MasterAkdJenisFilter) => void
  statusFilter: MasterAkdStatusFilter
  onStatusFilterChange: (value: MasterAkdStatusFilter) => void
  onRetry: () => void
  onEdit: (item: MasterAkdRecord) => void
  onDelete: (item: MasterAkdRecord) => void
  canManageMasterAkd?: boolean
}

/**
 * Search toolbar, AKD/AKL & status filters, and data table for Master Izin Edar records.
 */
export function MasterAkdTable({
  items,
  filteredItems,
  loading,
  error,
  searchQuery,
  onSearchChange,
  jenisFilter,
  onJenisFilterChange,
  statusFilter,
  onStatusFilterChange,
  onRetry,
  onEdit,
  onDelete,
  canManageMasterAkd = true,
}: MasterAkdTableProps) {
  return (
    <div
      className="w-full rounded-xl overflow-hidden"
      style={{
        backgroundColor: "var(--id-surface)",
        border: "1px solid var(--id-border)",
      }}
    >
      {/* Toolbar */}
      <div
        className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
        style={{ borderBottom: "1px solid var(--id-border)" }}
      >
        <div className="relative flex-1 max-w-md">
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--id-text-muted)" }}
          >
            <MagnifyingGlass className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nomor izin atau nama produk..."
            className="w-full pl-9 pr-3 py-2 rounded-lg text-sm outline-none"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex rounded-lg p-1"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
            }}
          >
            {(["ALL", "AKD", "AKL"] as const).map((tab) => {
              const active = jenisFilter === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onJenisFilterChange(tab)}
                  className="px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? "var(--id-primary)" : "transparent",
                    color: active ? "#ffffff" : "var(--id-text-muted)",
                  }}
                >
                  {tab === "ALL" ? "Semua" : tab}
                </button>
              )
            })}
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as MasterAkdStatusFilter)
            }
            aria-label="Filter status izin edar"
            className="px-3 py-2 rounded-lg text-xs font-medium outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Aktif Saja</option>
            <option value="INACTIVE">Nonaktif Saja</option>
          </select>

          <span className="text-xs font-medium" style={{ color: "var(--id-text-muted)" }}>
            Menampilkan {filteredItems.length} dari {items.length} data
          </span>
        </div>
      </div>

      {/* Error State */}
      {error ? (
        <div
          className="m-4 p-4 rounded-lg text-sm flex items-center justify-between gap-3"
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            color: "#ef4444",
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--id-surface)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            Coba Lagi
          </button>
        </div>
      ) : null}

      {/* Table */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              style={{
                backgroundColor: "var(--id-table-head)",
                borderBottom: "1px solid var(--id-border)",
              }}
            >
              <th
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--id-text-muted)" }}
              >
                Nomor Izin Edar
              </th>
              <th
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--id-text-muted)" }}
              >
                Jenis
              </th>
              <th
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--id-text-muted)" }}
              >
                Nama Produk Sesuai Izin
              </th>
              <th
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--id-text-muted)" }}
              >
                Masa Berlaku
              </th>
              <th
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--id-text-muted)" }}
              >
                Status
              </th>
              <th
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-right"
                style={{ color: "var(--id-text-muted)" }}
              >
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-12 text-center text-sm"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  Memuat daftar nomor izin edar...
                </td>
              </tr>
            ) : filteredItems.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-12 text-center text-sm"
                  style={{ color: "var(--id-text-muted)" }}
                >
                  {items.length === 0
                    ? "Belum ada data nomor izin edar. Klik 'Tambah Nomor Izin' untuk menambahkan."
                    : "Tidak ada data izin edar yang sesuai dengan pencarian atau filter Anda."}
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const expired = isDateExpired(item.masa_berlaku)
                return (
                  <tr
                    key={item.id}
                    style={{ borderBottom: "1px solid var(--id-border)" }}
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className="font-mono text-sm font-semibold"
                        style={{ color: "var(--id-heading)" }}
                      >
                        {item.nomor_izin}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold"
                        style={getStatusToneStyle(
                          item.jenis === "AKD" ? "success" : "info"
                        )}
                      >
                        {item.jenis}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div
                        className="text-sm font-medium max-w-xl"
                        style={{ color: "var(--id-text)" }}
                      >
                        {item.nama_produk}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-sm">
                      <span
                        style={{
                          color: expired ? "#ef4444" : "var(--id-text-muted)",
                          fontWeight: expired ? 600 : 400,
                        }}
                      >
                        {formatDateId(item.masa_berlaku)}
                      </span>
                      {expired ? (
                        <span
                          className="ml-2 text-xs px-1.5 py-0.5 rounded font-semibold"
                          style={{
                            backgroundColor: "rgba(239, 68, 68, 0.12)",
                            color: "#ef4444",
                          }}
                        >
                          Kedaluwarsa
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                        style={getStatusToneStyle(
                          item.is_active ? "success" : "neutral"
                        )}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{
                            backgroundColor: item.is_active
                              ? "var(--id-teal)"
                              : "var(--id-text-muted)",
                          }}
                        />
                        {item.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={!canManageMasterAkd}
                          title={
                            !canManageMasterAkd
                              ? "Perlu izin “Kelola Master Izin Edar AKD/AKL”"
                              : undefined
                          }
                          onClick={() => onEdit(item)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: "var(--id-surface-subtle)",
                            border: "1px solid var(--id-border)",
                            color: "var(--id-text)",
                          }}
                        >
                          <PencilSquare className="w-3.5 h-3.5" />
                          Ubah
                        </button>
                        <button
                          type="button"
                          disabled={!canManageMasterAkd}
                          title={
                            !canManageMasterAkd
                              ? "Perlu izin “Kelola Master Izin Edar AKD/AKL”"
                              : undefined
                          }
                          onClick={() => onDelete(item)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          style={{
                            backgroundColor: "rgba(239, 68, 68, 0.08)",
                            border: "1px solid rgba(239, 68, 68, 0.25)",
                            color: "#ef4444",
                          }}
                        >
                          <Trash className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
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

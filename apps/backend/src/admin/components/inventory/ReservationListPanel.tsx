import { Button, Table } from "@medusajs/ui"
import { useMemo } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId } from "../../lib/format"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  Eye,
  PencilSquare,
  Trash,
} from "../ui"
import {
  formatInventoryNumber,
  getInventoryDisplaySku,
  getInventoryDisplayTitle,
  type InventoryItemRecord,
  type ReservationRecord,
  resolveLocationName,
  type StockLocationOption,
} from "./types"

export interface ReservationListPanelProps {
  reservations: ReservationRecord[]
  total: number
  offset: number
  limit: number
  loading: boolean
  locations: StockLocationOption[]
  inventoryItems?: InventoryItemRecord[]
  locationFilter: string
  searchQuery: string
  canAdjustInventory: boolean
  onLocationFilterChange: (locationId: string) => void
  onSearchChange: (q: string) => void
  onOffsetChange: (nextOffset: number) => void
  onEditReservation: (reservation: ReservationRecord) => void
  onDeleteReservation: (reservation: ReservationRecord) => void
  onCreateReservation?: () => void
}

/**
 * UI Kit v2 panel for viewing, filtering, and managing stock reservations.
 */
export function ReservationListPanel({
  reservations,
  total,
  offset,
  limit,
  loading,
  locations,
  inventoryItems = [],
  locationFilter,
  searchQuery,
  canAdjustInventory,
  onLocationFilterChange,
  onSearchChange,
  onOffsetChange,
  onEditReservation,
  onDeleteReservation,
  onCreateReservation,
}: ReservationListPanelProps) {
  const itemLookup = useMemo(() => {
    const map = new Map<string, InventoryItemRecord>()
    for (const item of inventoryItems) {
      map.set(item.id, item)
    }
    return map
  }, [inventoryItems])

  const columns: AdminDataColumn<ReservationRecord>[] = useMemo(
    () => [
      {
        key: "sku_product",
        header: "SKU & Produk",
        render: (row) => {
          const fallbackItem = itemLookup.get(row.inventory_item_id)
          const itemSource = row.inventory_item ?? fallbackItem
          const sku = itemSource
            ? getInventoryDisplaySku(itemSource)
            : row.inventory_item_id
          const title = itemSource
            ? getInventoryDisplayTitle(itemSource)
            : "Item Inventaris"
          return (
            <div className="flex flex-col py-0.5 min-w-[180px]">
              <span className="font-mono text-xs font-semibold text-[var(--id-heading)]">
                {sku}
              </span>
              <span className="text-xs text-[var(--id-text-muted)] truncate max-w-[260px]">
                {title}
              </span>
            </div>
          )
        },
      },
      {
        key: "location",
        header: "Lokasi Gudang",
        render: (row) => (
          <span className="text-xs font-medium text-[var(--id-text)]">
            {resolveLocationName(row.location_id, locations)}
          </span>
        ),
      },
      {
        key: "quantity",
        header: "Jumlah Direservasi",
        align: "right",
        mono: true,
        render: (row) => (
          <span className="font-semibold text-[var(--id-heading)] whitespace-nowrap">
            {formatInventoryNumber(row.quantity)} unit
          </span>
        ),
      },
      {
        key: "source",
        header: "Sumber / Keterangan",
        render: (row) => {
          const isOrderBound = Boolean(row.line_item_id)
          const detailText =
            row.description?.trim() ||
            (row.line_item_id ? `Line Item: ${row.line_item_id}` : "Reservasi manual")
          return (
            <div className="flex flex-col items-start gap-1 py-0.5 max-w-[240px]">
              <AdminStatusBadge
                tone={isOrderBound ? "info" : "neutral"}
                label={isOrderBound ? "Pesanan" : "Manual"}
              />
              <span
                className="text-xs text-[var(--id-text-muted)] truncate max-w-full"
                title={detailText}
              >
                {detailText}
              </span>
            </div>
          )
        },
      },
      {
        key: "created_at",
        header: "Dibuat",
        render: (row) => (
          <span className="text-xs text-[var(--id-text-muted)] whitespace-nowrap">
            {formatDateTimeId(row.created_at)}
          </span>
        ),
      },
      {
        key: "actions",
        header: "Aksi",
        align: "right",
        render: (row) => {
          const groups: AdminActionMenuGroup[] = [
            {
              actions: [
                ...(canAdjustInventory
                  ? [
                      {
                        label: "Edit Reservasi",
                        icon: <PencilSquare className="w-4 h-4" />,
                        onClick: () => onEditReservation(row),
                      },
                    ]
                  : []),
                {
                  label: "Lihat SKU",
                  icon: <Eye className="w-4 h-4" />,
                  onClick: () =>
                    navigateAdmin(
                      `/app/interdispo-inventory/${encodeURIComponent(row.inventory_item_id)}`
                    ),
                },
                {
                  label: "Buka Tampilan Lanjutan",
                  icon: <ArrowUpRightOnBox className="w-4 h-4" />,
                  onClick: () => navigateAdmin("/app/reservations"),
                },
              ],
            },
            ...(canAdjustInventory
              ? [
                  {
                    actions: [
                      {
                        label: "Hapus Reservasi",
                        icon: <Trash className="w-4 h-4" />,
                        danger: true,
                        onClick: () => onDeleteReservation(row),
                      },
                    ],
                  },
                ]
              : []),
          ]

          return (
            <div
              className="flex items-center justify-end gap-1.5"
              onClick={(event) => event.stopPropagation()}
            >
              {canAdjustInventory ? (
                <Button
                  variant="secondary"
                  size="small"
                  onClick={() => onEditReservation(row)}
                >
                  Edit
                </Button>
              ) : null}
              <AdminActionMenu
                ariaLabel={`Aksi reservasi ${row.id}`}
                groups={groups}
              />
            </div>
          )
        },
      },
    ],
    [
      itemLookup,
      locations,
      canAdjustInventory,
      onEditReservation,
      onDeleteReservation,
    ]
  )

  const pageCount = Math.max(1, Math.ceil(total / limit))
  const pageIndex = Math.floor(offset / limit)
  const hasActiveFilter = Boolean(locationFilter || searchQuery.trim())

  return (
    <AdminPanel
      title="Reservasi Stok"
      description="Daftar alokasi stok yang sedang dikunci untuk pesanan maupun kebutuhan operasional gudang."
      padding="flush"
    >
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari SKU, produk, keterangan, atau ID pesanan...",
        }}
        filters={
          <select
            aria-label="Filter lokasi gudang"
            value={locationFilter}
            onChange={(event) => onLocationFilterChange(event.target.value)}
            className="h-8 rounded-md border px-2.5 text-xs font-medium outline-none transition-colors"
            style={{
              backgroundColor: "var(--id-surface)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            <option value="">Semua Lokasi Gudang</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        }
      />

      <AdminDataTable
        columns={columns}
        rows={reservations}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) =>
          navigateAdmin(
            `/app/interdispo-inventory/${encodeURIComponent(row.inventory_item_id)}`
          )
        }
        empty={
          <AdminEmptyState
            title={
              hasActiveFilter
                ? "Tidak ada reservasi yang cocok"
                : "Belum ada reservasi stok"
            }
            description={
              hasActiveFilter
                ? "Ubah kata kunci pencarian atau pilih lokasi gudang lainnya."
                : "Reservasi stok akan tampil di sini saat pesanan masuk atau reservasi manual dibuat."
            }
            action={
              !hasActiveFilter && canAdjustInventory && onCreateReservation ? (
                <Button
                  variant="primary"
                  size="small"
                  onClick={onCreateReservation}
                >
                  Buat Reservasi
                </Button>
              ) : undefined
            }
          />
        }
        footer={
          total > 0 ? (
            <Table.Pagination
              count={total}
              pageSize={limit}
              pageIndex={pageIndex}
              pageCount={pageCount}
              canPreviousPage={pageIndex > 0}
              canNextPage={pageIndex + 1 < pageCount}
              previousPage={() => onOffsetChange(Math.max(0, offset - limit))}
              nextPage={() => onOffsetChange(offset + limit)}
            />
          ) : undefined
        }
      />
    </AdminPanel>
  )
}

import { Button, Table } from "@medusajs/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import {
  AdminActionMenu,
  type AdminActionMenuGroup,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminSegmentedControl,
  AdminStatusBadge,
  ArrowUpRightOnBox,
  Eye,
  PencilSquare,
  Trash,
} from "../ui"
import {
  computeInventoryItemTotals,
  formatInventoryNumber,
  getInventoryDisplaySku,
  getInventoryDisplayTitle,
  getInventoryStockStatus,
  INVENTORY_STOCK_SEGMENT_OPTIONS,
  type InventoryItemRecord,
  type InventoryStockSegment,
  resolveLocationName,
  type StockLocationOption,
} from "./types"

export interface InventoryListPanelProps {
  items: InventoryItemRecord[]
  stockLocations: StockLocationOption[]
  total: number
  offset: number
  limit: number
  loading: boolean
  segment: InventoryStockSegment
  searchQuery: string
  canAdjustInventory: boolean
  onSearchChange: (q: string) => void
  onSegmentChange: (next: InventoryStockSegment) => void
  onOffsetChange: (nextOffset: number) => void
  onAdjustStock: (item: InventoryItemRecord) => void
  onDeleteItem: (item: InventoryItemRecord) => void
}

export function InventoryListPanel({
  items,
  stockLocations,
  total,
  offset,
  limit,
  loading,
  segment,
  searchQuery,
  canAdjustInventory,
  onSearchChange,
  onSegmentChange,
  onOffsetChange,
  onAdjustStock,
  onDeleteItem,
}: InventoryListPanelProps) {
  const columns: AdminDataColumn<InventoryItemRecord>[] = [
    {
      key: "sku_product",
      header: "SKU & Produk",
      render: (row) => {
        const sku = getInventoryDisplaySku(row)
        const title = getInventoryDisplayTitle(row)
        return (
          <div className="flex flex-col py-0.5 min-w-[180px]">
            <span className="font-mono text-xs font-semibold text-ui-fg-base">
              {sku}
            </span>
            <span
              className="text-xs text-ui-fg-subtle truncate max-w-[260px]"
              title={title}
            >
              {title}
            </span>
          </div>
        )
      },
    },
    {
      key: "locations",
      header: "Lokasi Gudang",
      render: (row) => {
        const levels = Array.isArray(row.location_levels)
          ? row.location_levels
          : []
        if (levels.length === 0) {
          return (
            <span className="text-xs text-ui-fg-muted">Belum ada lokasi</span>
          )
        }
        const names = levels.map((lvl) =>
          resolveLocationName(lvl.location_id, stockLocations)
        )
        const primary = names[0]
        const extraCount = names.length - 1
        return (
          <div className="flex flex-col py-0.5">
            <span className="text-xs font-medium text-ui-fg-base">
              {primary}
            </span>
            {extraCount > 0 ? (
              <span className="text-[11px] text-ui-fg-subtle">
                +{extraCount} lokasi lainnya
              </span>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "available",
      header: "Tersedia",
      align: "right",
      mono: true,
      render: (row) => {
        const { available } = computeInventoryItemTotals(row)
        return (
          <span className="font-semibold text-ui-fg-base whitespace-nowrap">
            {formatInventoryNumber(available)}
          </span>
        )
      },
    },
    {
      key: "reserved",
      header: "Direservasi",
      align: "right",
      mono: true,
      render: (row) => {
        const { reserved } = computeInventoryItemTotals(row)
        return (
          <span className="text-ui-fg-subtle whitespace-nowrap">
            {formatInventoryNumber(reserved)}
          </span>
        )
      },
    },
    {
      key: "stocked",
      header: "Total Stok",
      align: "right",
      mono: true,
      render: (row) => {
        const { stocked } = computeInventoryItemTotals(row)
        return (
          <span className="text-ui-fg-base whitespace-nowrap">
            {formatInventoryNumber(stocked)}
          </span>
        )
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const { available } = computeInventoryItemTotals(row)
        const meta = getInventoryStockStatus(available)
        return <AdminStatusBadge tone={meta.tone} label={meta.label} />
      },
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => {
        const skuLabel = getInventoryDisplaySku(row)
        const detailHref = `/app/interdispo-inventory/${encodeURIComponent(row.id)}`
        const primaryGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Lihat Detail",
              icon: <Eye className="w-4 h-4" />,
              onClick: () => navigateAdmin(detailHref),
            },
            ...(canAdjustInventory
              ? [
                  {
                    label: "Sesuaikan Stok",
                    icon: <PencilSquare className="w-4 h-4" />,
                    onClick: () => onAdjustStock(row),
                  },
                ]
              : []),
          ],
        }

        const dangerGroup: AdminActionMenuGroup = {
          actions: canAdjustInventory
            ? [
                {
                  label: "Hapus SKU",
                  icon: <Trash className="w-4 h-4" />,
                  danger: true,
                  onClick: () => onDeleteItem(row),
                },
              ]
            : [],
        }

        const advancedGroup: AdminActionMenuGroup = {
          actions: [
            {
              label: "Buka Tampilan Lanjutan",
              icon: <ArrowUpRightOnBox className="w-4 h-4" />,
              onClick: () => navigateAdmin("/app/inventory"),
            },
          ],
        }

        return (
          <div
            className="inline-flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="secondary"
              size="small"
              onClick={() => navigateAdmin(detailHref)}
            >
              <Eye className="w-3.5 h-3.5" />
              Detail
            </Button>
            <AdminActionMenu
              ariaLabel={`Aksi untuk SKU ${skuLabel}`}
              groups={[primaryGroup, dangerGroup, advancedGroup]}
            />
          </div>
        )
      },
    },
  ]

  const hasPrev = offset > 0
  const hasNext = offset + limit < total
  const pageIndex = Math.floor(offset / limit)
  const pageCount = Math.max(1, Math.ceil(total / limit))

  return (
    <AdminPanel padding="flush">
      <AdminFilterToolbar
        search={{
          value: searchQuery,
          onChange: onSearchChange,
          placeholder: "Cari kode SKU atau nama produk...",
        }}
        filters={
          <AdminSegmentedControl
            label="Filter status ketersediaan stok"
            options={INVENTORY_STOCK_SEGMENT_OPTIONS}
            value={segment}
            onChange={onSegmentChange}
          />
        }
      />

      <AdminDataTable
        columns={columns}
        rows={items}
        getRowId={(row) => row.id}
        loading={loading}
        onRowClick={(row) =>
          navigateAdmin(`/app/interdispo-inventory/${encodeURIComponent(row.id)}`)
        }
        empty={
          <AdminEmptyState
            title="Belum ada SKU inventaris sesuai filter"
            description="Ubah kata kunci pencarian atau pilih kategori status stok lainnya, atau tambahkan SKU baru."
          />
        }
        footer={
          total > 0 ? (
            <Table.Pagination
              className="px-0 py-0"
              count={total}
              pageSize={limit}
              pageIndex={pageIndex}
              pageCount={pageCount}
              canPreviousPage={hasPrev && !loading}
              canNextPage={hasNext && !loading}
              previousPage={() => onOffsetChange(Math.max(0, offset - limit))}
              nextPage={() => onOffsetChange(offset + limit)}
              translations={{
                of: "dari",
                results: "SKU",
                pages: "halaman",
                prev: "Sebelumnya",
                next: "Berikutnya",
              }}
            />
          ) : null
        }
      />
    </AdminPanel>
  )
}

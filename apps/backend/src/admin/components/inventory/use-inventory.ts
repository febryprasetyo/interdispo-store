import { useCallback, useEffect, useMemo, useState } from "react"
import {
  listInventoryItemsApi,
  listReservationsApi,
  listStockLocationsApi,
} from "./inventory-api"
import {
  computeInventoryKpis,
  type InventoryItemRecord,
  type InventoryKpiMetrics,
  type InventoryStockSegment,
  matchesInventorySegment,
  type ReservationRecord,
  type StockLocationOption,
} from "./types"

const DEFAULT_PAGE_SIZE = 20

export interface UseInventoryResult {
  items: InventoryItemRecord[]
  filteredItems: InventoryItemRecord[]
  paginatedItems: InventoryItemRecord[]
  skuTotal: number
  skuOffset: number
  skuLimit: number
  skuSearch: string
  skuSegment: InventoryStockSegment
  setSkuOffset: (offset: number) => void
  setSkuSearch: (q: string) => void
  setSkuSegment: (segment: InventoryStockSegment) => void

  reservations: ReservationRecord[]
  filteredReservations: ReservationRecord[]
  paginatedReservations: ReservationRecord[]
  reservationTotal: number
  reservationOffset: number
  reservationLimit: number
  reservationSearch: string
  reservationLocationId: string
  setReservationOffset: (offset: number) => void
  setReservationSearch: (q: string) => void
  setReservationLocationId: (locationId: string) => void

  stockLocations: StockLocationOption[]
  kpis: InventoryKpiMetrics
  loading: boolean
  error: string | null
  setError: (msg: string | null) => void
  reload: () => Promise<void>
}

export function useInventory(): UseInventoryResult {
  const [items, setItems] = useState<InventoryItemRecord[]>([])
  const [totalServerItems, setTotalServerItems] = useState<number>(0)
  const [reservations, setReservations] = useState<ReservationRecord[]>([])
  const [stockLocations, setStockLocations] = useState<StockLocationOption[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const [skuSearch, setSkuSearchState] = useState<string>("")
  const [skuSegment, setSkuSegmentState] = useState<InventoryStockSegment>("all")
  const [skuOffset, setSkuOffset] = useState<number>(0)
  const skuLimit = DEFAULT_PAGE_SIZE

  const [reservationSearch, setReservationSearchState] = useState<string>("")
  const [reservationLocationId, setReservationLocationIdState] = useState<string>("")
  const [reservationOffset, setReservationOffset] = useState<number>(0)
  const reservationLimit = DEFAULT_PAGE_SIZE

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [itemsRes, locationsRes, reservationsRes] = await Promise.all([
        listInventoryItemsApi({ limit: 200, offset: 0 }),
        listStockLocationsApi(100),
        listReservationsApi({ limit: 200, offset: 0 }),
      ])
      setItems(itemsRes.inventory_items)
      setTotalServerItems(itemsRes.count)
      setStockLocations(locationsRes.stock_locations)
      setReservations(reservationsRes.reservations)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data stok gudang dan reservasi."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const setSkuSearch = useCallback((q: string) => {
    setSkuSearchState(q)
    setSkuOffset(0)
  }, [])

  const setSkuSegment = useCallback((segment: InventoryStockSegment) => {
    setSkuSegmentState(segment)
    setSkuOffset(0)
  }, [])

  const setReservationSearch = useCallback((q: string) => {
    setReservationSearchState(q)
    setReservationOffset(0)
  }, [])

  const setReservationLocationId = useCallback((locationId: string) => {
    setReservationLocationIdState(locationId)
    setReservationOffset(0)
  }, [])

  const kpis = useMemo(
    () => computeInventoryKpis(items, totalServerItems || items.length),
    [items, totalServerItems]
  )

  const filteredItems = useMemo(() => {
    const q = skuSearch.trim().toLowerCase()
    return items.filter((item) => {
      if (!matchesInventorySegment(item, skuSegment)) return false
      if (!q) return true
      const sku = (item.sku ?? "").toLowerCase()
      const title = (item.title ?? "").toLowerCase()
      const desc = (item.description ?? "").toLowerCase()
      return sku.includes(q) || title.includes(q) || desc.includes(q)
    })
  }, [items, skuSearch, skuSegment])

  const paginatedItems = useMemo(
    () => filteredItems.slice(skuOffset, skuOffset + skuLimit),
    [filteredItems, skuOffset, skuLimit]
  )

  const itemById = useMemo(() => {
    const map = new Map<string, InventoryItemRecord>()
    for (const item of items) {
      map.set(item.id, item)
    }
    return map
  }, [items])

  const filteredReservations = useMemo(() => {
    const q = reservationSearch.trim().toLowerCase()
    return reservations.filter((res) => {
      if (reservationLocationId && res.location_id !== reservationLocationId) {
        return false
      }
      if (!q) return true
      const linkedItem = res.inventory_item ?? itemById.get(res.inventory_item_id)
      const sku = (linkedItem?.sku ?? "").toLowerCase()
      const title = (linkedItem?.title ?? "").toLowerCase()
      const desc = (res.description ?? "").toLowerCase()
      const lineItemId = (res.line_item_id ?? "").toLowerCase()
      const externalId = (res.external_id ?? "").toLowerCase()
      return (
        sku.includes(q) ||
        title.includes(q) ||
        desc.includes(q) ||
        lineItemId.includes(q) ||
        externalId.includes(q) ||
        res.id.toLowerCase().includes(q)
      )
    })
  }, [reservations, reservationLocationId, reservationSearch, itemById])

  const paginatedReservations = useMemo(
    () =>
      filteredReservations.slice(
        reservationOffset,
        reservationOffset + reservationLimit
      ),
    [filteredReservations, reservationOffset, reservationLimit]
  )

  return {
    items,
    filteredItems,
    paginatedItems,
    skuTotal: filteredItems.length,
    skuOffset,
    skuLimit,
    skuSearch,
    skuSegment,
    setSkuOffset,
    setSkuSearch,
    setSkuSegment,

    reservations,
    filteredReservations,
    paginatedReservations,
    reservationTotal: filteredReservations.length,
    reservationOffset,
    reservationLimit,
    reservationSearch,
    reservationLocationId,
    setReservationOffset,
    setReservationSearch,
    setReservationLocationId,

    stockLocations,
    kpis,
    loading,
    error,
    setError,
    reload,
  }
}

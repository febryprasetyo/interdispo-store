import { useCallback, useEffect, useRef, useState } from "react"
import type { ProviderMode } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { rbacFetch } from "../../lib/admin-access"
import type {
  AdminShippingCounts,
  AdminShippingItem,
  AdminShippingListResponse,
  AdminShippingStatusFilter,
} from "./types"

const EMPTY_COUNTS: AdminShippingCounts = {
  all: 0,
  awaiting_shipment: 0,
  confirmed: 0,
  in_transit: 0,
  delivered: 0,
}

export interface ShippingFeedback {
  type: "success" | "error" | "info" | "warning"
  message: string
}

export function useAdminShipping(canDispatchPickup: boolean) {
  const [shipments, setShipments] = useState<AdminShippingItem[]>([])
  const [counts, setCounts] = useState<AdminShippingCounts>(EMPTY_COUNTS)
  const [shippingMode, setShippingMode] = useState<ProviderMode>("mock")
  const [canSimulateErrors, setCanSimulateErrors] = useState(false)
  const [statusFilter, setStatusFilter] =
    useState<AdminShippingStatusFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [creatingOrderId, setCreatingOrderId] = useState<string | null>(null)
  const [simulatingId, setSimulatingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(
    null
  )
  const [simulateInsufficientBalance, setSimulateInsufficientBalance] =
    useState(false)
  const [feedback, setFeedback] = useState<ShippingFeedback | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
    }, 250)
    return () => window.clearTimeout(id)
  }, [searchQuery])

  const showFeedback = useCallback(
    (type: ShippingFeedback["type"], message: string) => {
      setFeedback({ type, message })
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
      }
      const durationMs = type === "error" ? 8000 : 4500
      timerRef.current = window.setTimeout(() => {
        setFeedback((prev) => (prev?.message === message ? null : prev))
      }, durationMs)
    },
    []
  )

  const fetchShipments = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      try {
        const params = new URLSearchParams()
        if (statusFilter !== "all") params.set("status", statusFilter)
        if (debouncedQuery) params.set("q", debouncedQuery)
        const qs = params.toString()
        const url = qs ? `/admin/shipping?${qs}` : "/admin/shipping"

        const res = await rbacFetch(url)
        const data = (await res.json()) as Partial<AdminShippingListResponse> & {
          message?: string
        }

        if (!res.ok) {
          throw new Error(data.message || "Gagal memuat data pengiriman.")
        }

        setShipments(Array.isArray(data.shipments) ? data.shipments : [])
        setCounts(data.counts ?? EMPTY_COUNTS)
        const nextMode = data.shippingMode === "live" ? "live" : "mock"
        setShippingMode(nextMode)
        setCanSimulateErrors(
          typeof data.canSimulateErrors === "boolean"
            ? data.canSimulateErrors
            : nextMode === "mock"
        )
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memuat data pengiriman."
        showFeedback("error", msg)
      } finally {
        setLoading(false)
      }
    },
    [statusFilter, debouncedQuery, showFeedback]
  )

  useEffect(() => {
    void fetchShipments()
  }, [fetchShipments])

  const handleCreateShipment = useCallback(
    async (item: AdminShippingItem) => {
      if (!canDispatchPickup) {
        showFeedback(
          "warning",
          "Anda belum punya izin “Minta Pickup Kurir & Cetak Label Massal” untuk membuat resi."
        )
        return
      }
      setCreatingOrderId(item.order_id)
      try {
        const shouldSimulateBalance =
          canSimulateErrors && simulateInsufficientBalance
        const res = await rbacFetch(
          `/admin/shipping/${encodeURIComponent(item.order_id)}/create-shipment`,
          shouldSimulateBalance
            ? {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ simulateError: "insufficient_balance" }),
              }
            : { method: "POST" }
        )
        const data = (await res.json()) as {
          shipment?: AdminShippingItem
          shippingMode?: ProviderMode
          message?: string
        }
        if (!res.ok) {
          throw new Error(data.message || "Gagal membuat resi pengiriman.")
        }
        if (data.shippingMode) {
          setShippingMode(data.shippingMode)
        }
        showFeedback(
          "success",
          `Resi untuk pesanan ${item.display_id} berhasil dibuat (${data.shipment?.waybill_id ?? "terjadwal"}).`
        )
        await fetchShipments(true)
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal membuat resi pengiriman."
        showFeedback("error", msg)
      } finally {
        setCreatingOrderId(null)
      }
    },
    [
      canDispatchPickup,
      canSimulateErrors,
      fetchShipments,
      showFeedback,
      simulateInsufficientBalance,
    ]
  )

  const handleSimulateStep = useCallback(
    async (item: AdminShippingItem) => {
      if (shippingMode === "live") return
      if (!canDispatchPickup) {
        showFeedback(
          "warning",
          "Anda belum punya izin “Minta Pickup Kurir & Cetak Label Massal” untuk simulasi kurir."
        )
        return
      }
      const targetId = item.shipment_id ?? item.id
      setSimulatingId(targetId)
      try {
        const res = await rbacFetch(
          `/admin/shipping/${encodeURIComponent(targetId)}/simulate-step`,
          { method: "POST" }
        )
        const data = (await res.json()) as {
          status?: string
          shipment?: AdminShippingItem
          message?: string
        }
        if (!res.ok) {
          throw new Error(data.message || "Gagal mensimulasikan progres kurir.")
        }
        showFeedback(
          "success",
          `Status pengiriman ${item.display_id} diperbarui menjadi ${data.status ?? "tahap berikutnya"}.`
        )
        await fetchShipments(true)
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal mensimulasikan progres kurir."
        showFeedback("error", msg)
      } finally {
        setSimulatingId(null)
      }
    },
    [shippingMode, canDispatchPickup, fetchShipments, showFeedback]
  )

  const handleCopyWaybill = useCallback(
    async (item: AdminShippingItem) => {
      if (!item.waybill_id) return
      try {
        await navigator.clipboard.writeText(item.waybill_id)
        setCopiedId(item.id)
        showFeedback("info", `Nomor resi ${item.waybill_id} berhasil disalin.`)
        window.setTimeout(() => {
          setCopiedId((prev) => (prev === item.id ? null : prev))
        }, 2000)
      } catch {
        showFeedback("info", `Nomor resi: ${item.waybill_id}`)
      }
    },
    [showFeedback]
  )

  const selectedShipment =
    shipments.find((s) => s.id === selectedShipmentId) ?? null

  return {
    shipments,
    counts,
    shippingMode,
    canSimulateErrors,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    loading,
    creatingOrderId,
    simulatingId,
    copiedId,
    selectedShipment,
    setSelectedShipmentId,
    simulateInsufficientBalance,
    setSimulateInsufficientBalance,
    feedback,
    clearFeedback: () => setFeedback(null),
    fetchShipments,
    handleCreateShipment,
    handleSimulateStep,
    handleCopyWaybill,
  }
}

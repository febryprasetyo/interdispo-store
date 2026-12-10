import { Button } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import {
  AdminFeedbackBanner,
  AdminModal,
  AdminStatusBadge,
} from "../ui"
import type { OpnameVarianceItem, StockLocation } from "./types"

export interface OpnameApplyResult {
  appliedCount: number
  failedCount: number
  locationName: string
}

export interface OpnameApplyModalProps {
  open: boolean
  onClose: () => void
  variances: OpnameVarianceItem[]
  locations: StockLocation[]
  onApplied: (result: OpnameApplyResult) => void
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const json = (await res.json()) as { message?: string; error?: string }
    if (typeof json.message === "string" && json.message.trim()) {
      return json.message.trim()
    }
    if (typeof json.error === "string" && json.error.trim()) {
      return json.error.trim()
    }
  } catch {
    // Fallback to HTTP status message
  }
  return `Permintaan gagal (${res.status})`
}

export function OpnameApplyModal({
  open,
  onClose,
  variances,
  locations,
  onApplied,
}: OpnameApplyModalProps) {
  const [selectedLocationId, setSelectedLocationId] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null
  )
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [failedItems, setFailedItems] = useState<
    Array<{ sku: string; reason: string }>
  >([])

  useEffect(() => {
    if (!open) return
    setErrorBanner(null)
    setFailedItems([])
    setProgress(null)
    if (locations.length > 0) {
      setSelectedLocationId((prev) =>
        locations.some((loc) => loc.id === prev) ? prev : locations[0].id
      )
    } else {
      setSelectedLocationId("")
    }
  }, [open, locations])

  const selectedLocation = locations.find(
    (loc) => loc.id === selectedLocationId
  )
  const canSubmit =
    !submitting &&
    variances.length > 0 &&
    Boolean(selectedLocationId) &&
    locations.length > 0

  const handleApply = async () => {
    if (!canSubmit || !selectedLocationId) return

    setSubmitting(true)
    setErrorBanner(null)
    setFailedItems([])
    setProgress({ done: 0, total: variances.length })

    let appliedCount = 0
    const failures: Array<{ sku: string; reason: string }> = []

    for (let i = 0; i < variances.length; i += 1) {
      const item = variances[i]
      const hasExistingLevel = item.locationLevels.some(
        (lvl) => lvl.locationId === selectedLocationId
      )
      const otherLocationsStocked = item.locationLevels
        .filter((lvl) => lvl.locationId !== selectedLocationId)
        .reduce((sum, lvl) => sum + lvl.stocked, 0)
      const targetStocked = Math.max(
        0,
        item.physicalStocked - otherLocationsStocked
      )

      try {
        const endpoint = hasExistingLevel
          ? `/admin/inventory-items/${encodeURIComponent(item.id)}/location-levels/${encodeURIComponent(selectedLocationId)}`
          : `/admin/inventory-items/${encodeURIComponent(item.id)}/location-levels`
        const payload = hasExistingLevel
          ? { stocked_quantity: targetStocked }
          : { location_id: selectedLocationId, stocked_quantity: targetStocked }

        const res = await rbacFetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })

        if (!res.ok) {
          const reason = await readErrorMessage(res)
          failures.push({ sku: item.sku, reason })
        } else {
          appliedCount += 1
        }
      } catch (err) {
        failures.push({
          sku: item.sku,
          reason:
            err instanceof Error
              ? err.message
              : "Kesalahan jaringan saat menyimpan stok",
        })
      }

      setProgress({ done: i + 1, total: variances.length })
    }

    setSubmitting(false)
    const locationName = selectedLocation?.name || "Gudang Utama"

    if (failures.length > 0) {
      setFailedItems(failures)
      setErrorBanner(
        appliedCount > 0
          ? `${appliedCount} SKU berhasil diperbarui, namun ${failures.length} SKU gagal diterapkan.`
          : `Gagal menerapkan penyesuaian untuk ${failures.length} SKU.`
      )
      if (appliedCount > 0) {
        onApplied({
          appliedCount,
          failedCount: failures.length,
          locationName,
        })
      }
      return
    }

    onApplied({
      appliedCount,
      failedCount: 0,
      locationName,
    })
    onClose()
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={submitting}
      size="2xl"
      title="Terapkan Penyesuaian Stok Opname"
      subtitle="Perbarui stok sistem sesuai hasil perhitungan fisik untuk seluruh SKU yang memiliki selisih."
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            size="small"
            disabled={submitting}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="button"
            size="small"
            disabled={!canSubmit}
            isLoading={submitting}
            onClick={() => void handleApply()}
          >
            {submitting && progress
              ? `Menerapkan (${progress.done}/${progress.total})...`
              : `Terapkan ${variances.length} SKU`}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {locations.length === 0 ? (
          <AdminFeedbackBanner
            type="error"
            message="Belum ada lokasi gudang terdaftar. Tambahkan lokasi gudang terlebih dahulu sebelum menerapkan penyesuaian stok."
          />
        ) : (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="opname-target-location"
              className="text-xs font-semibold"
              style={{ color: "var(--id-heading)" }}
            >
              Lokasi Gudang Target
            </label>
            <select
              id="opname-target-location"
              value={selectedLocationId}
              disabled={submitting || locations.length === 1}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="w-full rounded-md px-3 py-2 text-xs outline-none disabled:opacity-75"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                border: "1px solid var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
            {locations.length === 1 ? (
              <p
                className="text-[11px]"
                style={{ color: "var(--id-text-muted)" }}
              >
                Gudang utama dipilih otomatis karena hanya terdapat 1 lokasi
                gudang aktif.
              </p>
            ) : null}
          </div>
        )}

        {errorBanner ? (
          <AdminFeedbackBanner
            type="error"
            message={errorBanner}
            onClose={() => setErrorBanner(null)}
          />
        ) : null}

        {failedItems.length > 0 ? (
          <div
            className="rounded-md p-3 text-xs flex flex-col gap-1"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            <p className="font-semibold" style={{ color: "var(--id-heading)" }}>
              Detail SKU yang Gagal Diterapkan:
            </p>
            <ul className="list-disc pl-4 space-y-0.5">
              {failedItems.map((fail) => (
                <li key={fail.sku}>
                  <span className="font-mono font-semibold">{fail.sku}</span>:{" "}
                  {fail.reason}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {progress && submitting ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: "var(--id-text-muted)" }}>
                Menyimpan penyesuaian stok ke sistem...
              </span>
              <span
                className="font-mono font-semibold"
                style={{ color: "var(--id-heading)" }}
              >
                {progress.done} / {progress.total}
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: "var(--id-surface-subtle)" }}
            >
              <div
                className="h-full transition-all"
                style={{
                  width: `${Math.round((progress.done / Math.max(1, progress.total)) * 100)}%`,
                  backgroundColor: "var(--id-primary)",
                }}
              />
            </div>
          </div>
        ) : null}

        <div
          className="max-h-72 overflow-y-auto rounded-lg"
          style={{ border: "1px solid var(--id-border)" }}
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className="text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--id-surface-subtle)",
                  borderBottom: "1px solid var(--id-border)",
                  color: "var(--id-text-muted)",
                }}
              >
                <th className="px-3 py-2">SKU</th>
                <th className="px-3 py-2">Item Produk</th>
                <th className="px-3 py-2 text-right">Sistem</th>
                <th className="px-3 py-2 text-right">Fisik</th>
                <th className="px-3 py-2 text-right">Selisih</th>
              </tr>
            </thead>
            <tbody>
              {variances.map((item) => (
                <tr
                  key={item.id}
                  style={{ borderBottom: "1px solid var(--id-border)" }}
                >
                  <td
                    className="px-3 py-2 font-mono text-xs font-semibold"
                    style={{ color: "var(--id-heading)" }}
                  >
                    {item.sku}
                  </td>
                  <td
                    className="px-3 py-2 text-xs"
                    style={{ color: "var(--id-text)" }}
                  >
                    {item.title}
                  </td>
                  <td
                    className="px-3 py-2 text-right font-mono text-xs"
                    style={{ color: "var(--id-text-muted)" }}
                  >
                    {item.systemStocked}
                  </td>
                  <td
                    className="px-3 py-2 text-right font-mono text-xs font-semibold"
                    style={{ color: "var(--id-heading)" }}
                  >
                    {item.physicalStocked}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <AdminStatusBadge
                      tone={item.delta < 0 ? "danger" : "warning"}
                      label={
                        item.delta > 0
                          ? `+${item.delta} unit`
                          : `${item.delta} unit`
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminModal>
  )
}

import { Input, Label, Textarea } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type { AdminPointsAdjustInput } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { AdminSegmentedControl, MedusaPrompt } from "../ui"
import { formatPoints } from "./points-labels"

type AdjustMode = "add" | "subtract"

const MIN_REASON = 5
const MAX_REASON = 300
const MAX_POINTS = 1_000_000

export interface PointsAdjustModalProps {
  open: boolean
  customerName: string
  activeBalance: number
  saving: boolean
  onClose: () => void
  onConfirm: (input: AdminPointsAdjustInput) => Promise<void> | void
}

/**
 * Manual points correction. Reason is required and stored with the admin's email on the
 * ledger row; it is not shown to the customer.
 */
export function PointsAdjustModal({
  open,
  customerName,
  activeBalance,
  saving,
  onClose,
  onConfirm,
}: PointsAdjustModalProps) {
  const [mode, setMode] = useState<AdjustMode>("add")
  const [amount, setAmount] = useState("")
  const [reason, setReason] = useState("")

  useEffect(() => {
    if (!open) return
    setMode("add")
    setAmount("")
    setReason("")
  }, [open])

  const points = Math.floor(Number(amount))
  const validAmount = Number.isInteger(points) && points > 0 && points <= MAX_POINTS
  const exceeds = mode === "subtract" && validAmount && points > Math.max(0, activeBalance)
  const trimmed = reason.trim()
  const ready = validAmount && !exceeds && trimmed.length >= MIN_REASON && trimmed.length <= MAX_REASON
  const nextBalance = validAmount ? activeBalance + (mode === "add" ? points : -points) : activeBalance

  return (
    <MedusaPrompt
      variant="confirmation"
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) onClose()
      }}
    >
      <MedusaPrompt.Content>
        <MedusaPrompt.Header>
          <MedusaPrompt.Title>Koreksi Poin Dispo</MedusaPrompt.Title>
          <MedusaPrompt.Description>
            Saldo aktif {customerName}: {formatPoints(activeBalance)} poin. Poin tambahan langsung aktif
            dan berlaku seperti poin belanja. Pengurangan diambil dari poin yang paling cepat hangus.
          </MedusaPrompt.Description>
        </MedusaPrompt.Header>

        <div className="px-6 pb-4 flex flex-col gap-3">
          <AdminSegmentedControl<AdjustMode>
            label="Jenis koreksi"
            value={mode}
            onChange={setMode}
            options={[
              { value: "add", label: "Tambah Poin" },
              { value: "subtract", label: "Kurangi Poin" },
            ]}
          />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="points-adjust-amount" size="small" weight="plus">
              Jumlah poin
            </Label>
            <Input
              id="points-adjust-amount"
              type="number"
              min={1}
              max={MAX_POINTS}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Contoh: 100"
            />
            <span className="text-xs" style={{ color: exceeds ? "var(--id-danger, #ef4444)" : "var(--id-text-muted)" }}>
              {exceeds
                ? `Melebihi saldo aktif (${formatPoints(Math.max(0, activeBalance))} poin).`
                : `Saldo aktif setelah koreksi: ${formatPoints(nextBalance)} poin.`}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="points-adjust-reason" size="small" weight="plus">
              Alasan koreksi (internal)
            </Label>
            <Textarea
              id="points-adjust-reason"
              rows={2}
              maxLength={MAX_REASON}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Kompensasi keterlambatan pengiriman, tiket CS-2026-118"
            />
          </div>
        </div>

        <MedusaPrompt.Footer>
          <MedusaPrompt.Cancel disabled={saving}>Batal</MedusaPrompt.Cancel>
          <MedusaPrompt.Action
            disabled={saving || !ready}
            onClick={(e) => {
              e.preventDefault()
              if (ready) void onConfirm({ points: mode === "add" ? points : -points, reason: trimmed })
            }}
          >
            {saving ? "Menyimpan..." : "Simpan Koreksi"}
          </MedusaPrompt.Action>
        </MedusaPrompt.Footer>
      </MedusaPrompt.Content>
    </MedusaPrompt>
  )
}

"use client"

import { useEffect, useMemo, useState } from "react"
import { ChevronDown, ChevronUp, Info } from "lucide-react"
import type { PaymentChannelConfig, PaymentChannelGroup } from "@interdispo/shared-types"
import { ModalDialog } from "@/components/ui"
import type { PaymentChannel } from "@/lib/data/types"
import { PaymentBrandLogo } from "./PaymentBrandLogo"

export interface PaymentSelectorModalProps {
  open: boolean
  channels: PaymentChannelConfig[]
  selected: PaymentChannel
  onClose: () => void
  onConfirm: (channel: PaymentChannel) => void
}

const MODAL_GROUPS: Array<{
  id: PaymentChannelGroup
  title: string
}> = [
  { id: "qris", title: "QRIS (Semua E-Wallet & m-Banking)" },
  { id: "ewallet", title: "Dompet Digital (E-Wallet)" },
  { id: "va", title: "Transfer Virtual Account" },
]

/**
 * Tokopedia / Ruparupa-style payment method modal with accordion groups
 * ordered: QRIS -> E-Wallet -> Transfer Virtual Account.
 */
export function PaymentSelectorModal({
  open,
  channels,
  selected,
  onClose,
  onConfirm,
}: PaymentSelectorModalProps) {
  const [draft, setDraft] = useState<PaymentChannel>(selected)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    qris: true,
    ewallet: false,
    va: false,
  })

  useEffect(() => {
    if (open) {
      setDraft(selected)
      setExpanded({ qris: true, ewallet: false, va: false })
    }
  }, [open, selected])

  const grouped = useMemo(() => {
    const active = channels
      .filter((c) => c.enabled !== false)
      .slice()
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))

    return MODAL_GROUPS.map((g) => ({
      ...g,
      items: active.filter((c) => c.group === g.id),
    })).filter((g) => g.items.length > 0)
  }, [channels])

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Metode Pembayaran"
      headerVariant="light"
      maxWidthClassName="max-w-md"
      bodyClassName="max-h-[65vh] overflow-y-auto divide-y divide-slate-200 p-0"
      footer={
        <button
          type="button"
          onClick={() => onConfirm(draft)}
          className="w-full rounded-xl bg-[#048987] py-3 text-sm font-bold text-white hover:bg-[#03706e] transition-colors"
        >
          Pilih
        </button>
      }
    >
      {grouped.map((group) => {
        const isOpen = expanded[group.id] ?? true
        return (
          <div key={group.id} className="px-5 py-3.5">
            <button
              type="button"
              onClick={() =>
                setExpanded({
                  qris: group.id === "qris" ? !isOpen : false,
                  ewallet: group.id === "ewallet" ? !isOpen : false,
                  va: group.id === "va" ? !isOpen : false,
                })
              }
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between py-1.5 text-left"
            >
              <span className="flex items-center gap-2 text-sm font-bold text-[#01244D]">
                <span>{group.title}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {group.items.length}
                </span>
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                {isOpen ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </span>
            </button>

            {isOpen && (
              <div className="mt-3 space-y-2">
                {group.id === "va" && (
                  <div className="flex items-start gap-2 rounded-xl bg-[#EEF5FC] px-3 py-2.5 text-xs text-[#014EA2]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Untuk melakukan <strong>transfer dari bank lainnya</strong>, silakan pilih{" "}
                      <strong>Bank Permata</strong>.
                    </span>
                  </div>
                )}

                {group.items.map((opt) => {
                  const id = opt.id as PaymentChannel
                  const isSelected = draft === id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraft(id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                        isSelected
                          ? "border-[#048987] bg-[#F0FBFB]"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <PaymentBrandLogo
                          channel={opt.id}
                          shortBadge={opt.shortBadge}
                          logoUrl={opt.logoUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#01244D]">
                            {opt.label}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {opt.subtitle}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                          isSelected
                            ? "border-[#048987] bg-[#048987]"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isSelected && (
                          <span className="h-2 w-2 rounded-full bg-white" />
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </ModalDialog>
  )
}

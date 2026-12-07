import { useState } from "react"
import type { CSSProperties } from "react"
import { EditIcon, SectionCard, ToggleSwitch } from "../ui"
import type { PaymentChannelConfig } from "./types"

export interface ChannelGroupSectionProps {
  title: string
  subtitle: string
  channels: PaymentChannelConfig[]
  readOnly: boolean
  saving: boolean
  onUpdateChannel: (
    id: string,
    patch: Partial<PaymentChannelConfig>
  ) => void
}

const INPUT_STYLE: CSSProperties = {
  backgroundColor: "var(--id-surface-subtle)",
  borderColor: "var(--id-border)",
  color: "var(--id-text)",
}

export function ChannelGroupSection({
  title,
  subtitle,
  channels,
  readOnly,
  saving,
  onUpdateChannel,
}: ChannelGroupSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const sorted = [...channels].sort((a, b) => a.sortOrder - b.sortOrder)

  if (sorted.length === 0) {
    return null
  }

  return (
    <SectionCard title={title} subtitle={subtitle}>
      <div className="flex flex-col gap-3">
        {sorted.map((ch) => {
          const isExpanded = expandedId === ch.id
          return (
            <div
              key={ch.id}
              className="rounded-xl border overflow-hidden"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderColor: "var(--id-border)",
              }}
            >
              <div className="p-4 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-sm font-semibold"
                        style={{ color: "var(--id-heading)" }}
                      >
                        {ch.label}
                      </span>
                      <span
                        className="font-mono text-[11px] px-2 py-0.5 rounded border"
                        style={{
                          backgroundColor: "var(--id-surface)",
                          borderColor: "var(--id-border)",
                          color: "var(--id-text-muted)",
                        }}
                      >
                        {ch.id}
                      </span>
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded border"
                        style={{
                          backgroundColor: "var(--id-tint)",
                          borderColor: "var(--id-badge-blue-border)",
                          color: "var(--id-primary)",
                        }}
                      >
                        Urutan #{ch.sortOrder}
                      </span>
                    </div>

                    <p
                      className="text-xs leading-relaxed"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      {ch.subtitle}
                    </p>

                    <div
                      className="text-[11px] font-medium flex flex-wrap gap-2.5 mt-0.5"
                      style={{ color: "var(--id-teal)" }}
                    >
                      <span>Biaya: {ch.feeLabel}</span>
                      <span>•</span>
                      <span>Settlement: {ch.settlement}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : ch.id)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer"
                      style={{
                        backgroundColor: "var(--id-surface)",
                        borderColor: "var(--id-border)",
                        color: "var(--id-text)",
                      }}
                    >
                      <EditIcon className="w-3.5 h-3.5" />
                      <span>
                        {isExpanded
                          ? "Tutup"
                          : readOnly
                            ? "Detail"
                            : "Ubah Detail"}
                      </span>
                    </button>

                    <div className="w-40">
                      <ToggleSwitch
                        checked={ch.enabled}
                        onChange={(next) =>
                          onUpdateChannel(ch.id, { enabled: next })
                        }
                        disabled={readOnly || saving}
                        label={ch.enabled ? "Aktif" : "Nonaktif"}
                      />
                    </div>
                  </div>
                </div>

                {ch.description ? (
                  <p
                    className="text-xs pt-2 border-t"
                    style={{
                      borderColor: "var(--id-border)",
                      color: "var(--id-text-muted)",
                    }}
                  >
                    {ch.description}
                  </p>
                ) : null}
              </div>

              {isExpanded ? (
                <div
                  className="p-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                  style={{
                    backgroundColor: "var(--id-surface)",
                    borderColor: "var(--id-border)",
                  }}
                >
                  <div className="flex flex-col gap-1">
                    <label
                      className="text-xs font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      Label Tampilan
                    </label>
                    <input
                      type="text"
                      disabled={readOnly || saving}
                      value={ch.label}
                      onChange={(e) =>
                        onUpdateChannel(ch.id, { label: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border disabled:opacity-60"
                      style={INPUT_STYLE}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      className="text-xs font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      Urutan Tampil
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      disabled={readOnly || saving}
                      value={ch.sortOrder}
                      onChange={(e) => {
                        const val = Number.parseInt(e.target.value, 10)
                        onUpdateChannel(ch.id, {
                          sortOrder: Number.isNaN(val) ? 1 : Math.max(1, val),
                        })
                      }}
                      className="w-full px-3 py-2 rounded-lg text-xs border disabled:opacity-60"
                      style={INPUT_STYLE}
                    />
                  </div>

                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label
                      className="text-xs font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      Subjudul Checkout
                    </label>
                    <input
                      type="text"
                      disabled={readOnly || saving}
                      value={ch.subtitle}
                      onChange={(e) =>
                        onUpdateChannel(ch.id, { subtitle: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border disabled:opacity-60"
                      style={INPUT_STYLE}
                    />
                  </div>

                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label
                      className="text-xs font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      URL Logo Kanal (Garage)
                    </label>
                    <input
                      type="url"
                      disabled={readOnly || saving}
                      value={ch.logoUrl ?? ""}
                      placeholder="Kosongkan untuk menampilkan badge teks"
                      onChange={(e) =>
                        onUpdateChannel(ch.id, { logoUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border disabled:opacity-60"
                      style={INPUT_STYLE}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      className="text-xs font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      Label Biaya / MDR
                    </label>
                    <input
                      type="text"
                      disabled={readOnly || saving}
                      value={ch.feeLabel}
                      onChange={(e) =>
                        onUpdateChannel(ch.id, { feeLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border disabled:opacity-60"
                      style={INPUT_STYLE}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      className="text-xs font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      Jadwal Pencairan Dana
                    </label>
                    <input
                      type="text"
                      disabled={readOnly || saving}
                      value={ch.settlement}
                      onChange={(e) =>
                        onUpdateChannel(ch.id, { settlement: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border disabled:opacity-60"
                      style={INPUT_STYLE}
                    />
                  </div>

                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label
                      className="text-xs font-semibold"
                      style={{ color: "var(--id-heading)" }}
                    >
                      Catatan Internal
                    </label>
                    <textarea
                      rows={2}
                      disabled={readOnly || saving}
                      value={ch.description}
                      onChange={(e) =>
                        onUpdateChannel(ch.id, { description: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border disabled:opacity-60"
                      style={INPUT_STYLE}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </SectionCard>
  )
}

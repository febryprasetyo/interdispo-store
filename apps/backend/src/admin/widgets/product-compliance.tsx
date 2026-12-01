import type { ComponentType, SVGProps } from "react"
import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { CheckCircleSolid, DocumentText, ShieldCheck } from "@medusajs/icons"

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>

const ShieldCheckIcon = ShieldCheck as unknown as IconComponent
const DocumentTextIcon = DocumentText as unknown as IconComponent
const CheckCircleIcon = CheckCircleSolid as unknown as IconComponent

interface ProductMetadata {
  nie_akd_akl?: string
  sterilitas?: string
  kemasan_unit?: string
  requires_unboxing_video?: boolean
  brand?: string
  [key: string]: unknown
}

interface ProductComplianceWidgetProps {
  data?: {
    metadata?: ProductMetadata | null
  }
}

export const config = defineWidgetConfig({
  zone: "product.details.side.before",
})

export default function ProductComplianceWidget({ data }: ProductComplianceWidgetProps) {
  const metadata = data?.metadata ?? {}
  const nie =
    typeof metadata.nie_akd_akl === "string" && metadata.nie_akd_akl.trim().length > 0
      ? metadata.nie_akd_akl
      : "Belum Terdaftar"
  const sterilitas =
    typeof metadata.sterilitas === "string" && metadata.sterilitas.trim().length > 0
      ? metadata.sterilitas
      : "Non-Steril"
  const kemasan =
    typeof metadata.kemasan_unit === "string" && metadata.kemasan_unit.trim().length > 0
      ? metadata.kemasan_unit
      : "Unit Satuan"
  const requiresUnboxing =
    typeof metadata.requires_unboxing_video === "boolean"
      ? metadata.requires_unboxing_video
      : true

  const isSterile = /steril/i.test(sterilitas) && !/non[-\s]?steril/i.test(sterilitas)

  return (
    <div
      className="rounded-xl border p-5 shadow-sm space-y-4"
      style={{
        backgroundColor: "var(--id-surface)",
        borderColor: "var(--id-border)",
        color: "var(--id-text)",
      }}
    >
      <div
        className="flex items-center justify-between pb-3 border-b"
        style={{ borderColor: "var(--id-border)" }}
      >
        <div className="flex items-center gap-2">
          <ShieldCheckIcon
            className="w-5 h-5"
            style={{ color: "var(--id-teal)" }}
          />
          <h3
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--id-heading)" }}
          >
            Kepatuhan Produk &amp; Izin Edar
          </h3>
        </div>
        <span
          className="text-[10px] font-bold px-2 py-0.5 rounded border bg-teal-500/10 border-teal-500/25"
          style={{ color: "var(--id-teal)" }}
        >
          CDAKB
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <label
            className="text-[11px] font-medium uppercase tracking-wide block"
            style={{ color: "var(--id-text-muted)" }}
          >
            Nomor Izin Edar Kemenkes RI
          </label>
          <div
            className="font-mono text-xs font-bold mt-0.5 p-2 rounded border flex items-center justify-between gap-2"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
              color: "var(--id-text)",
            }}
          >
            <span className="truncate">{nie}</span>
            <DocumentTextIcon
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: "var(--id-text-muted)" }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              className="text-[11px] font-medium uppercase tracking-wide block"
              style={{ color: "var(--id-text-muted)" }}
            >
              Status Sterilitas
            </label>
            <div
              className="text-xs font-semibold mt-0.5 flex items-center gap-1.5"
              style={{ color: "var(--id-text)" }}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isSterile ? "bg-teal-500" : "bg-slate-400"
                }`}
              />
              <span>{sterilitas}</span>
            </div>
          </div>
          <div>
            <label
              className="text-[11px] font-medium uppercase tracking-wide block"
              style={{ color: "var(--id-text-muted)" }}
            >
              Kemasan Distribusi
            </label>
            <div
              className="text-xs font-semibold mt-0.5"
              style={{ color: "var(--id-text)" }}
            >
              {kemasan}
            </div>
          </div>
        </div>

        <div
          className="pt-2 border-t flex items-center justify-between text-xs"
          style={{ borderColor: "var(--id-border)" }}
        >
          <span style={{ color: "var(--id-text-muted)" }}>
            Wajib Video Unboxing:
          </span>
          {requiresUnboxing ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/25">
              <CheckCircleIcon className="w-3 h-3" /> Wajib
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded border"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                borderColor: "var(--id-border)",
                color: "var(--id-text-muted)",
              }}
            >
              Opsional
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

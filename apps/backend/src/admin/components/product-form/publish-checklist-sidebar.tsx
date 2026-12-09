import { CheckCircleIcon, SpinnerIcon, ToggleSwitch } from "../ui"
import { CARD_STYLE } from "./constants"
import type { ProductChecklist, ProductFormFields, UpdateProductField } from "./types"

export interface PublishChecklistSidebarProps {
  checklist: ProductChecklist
  isEdit: boolean
  savingStatus: "published" | "draft" | null
  onSaveDraft: () => void
  onCancel: () => void
  fields: ProductFormFields
  onFieldChange: UpdateProductField
}

export function PublishChecklistSidebar({
  checklist,
  isEdit,
  savingStatus,
  onSaveDraft,
  onCancel,
  fields,
  onFieldChange,
}: PublishChecklistSidebarProps) {
  return (
    <div className="xl:sticky xl:top-6 flex flex-col gap-5">
      <div className="rounded-xl border p-5 shadow-sm space-y-3" style={CARD_STYLE}>
        <h3 className="text-sm font-bold" style={{ color: "var(--id-heading)" }}>
          Tampilan Storefront
        </h3>
        <ToggleSwitch
          label="Label Promo"
          description="Diutamakan di bagian Promo & Penawaran (mode otomatis)."
          checked={fields.isBestDeal}
          onChange={(v) => onFieldChange("isBestDeal", v)}
        />
        <ToggleSwitch
          label="Produk Terlaris"
          description="Diutamakan di Produk Terlaris dan etalase kategori otomatis."
          checked={fields.isBestSeller}
          onChange={(v) => onFieldChange("isBestSeller", v)}
        />
      </div>
      <div className="rounded-xl border p-5 shadow-sm space-y-4" style={CARD_STYLE}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold" style={{ color: "var(--id-heading)" }}>
            Indikator Kelengkapan Produk
          </h3>
          <span
            className="font-mono text-sm font-extrabold"
            style={{
              color:
                checklist.percent === 100
                  ? "var(--id-teal)"
                  : "var(--id-primary)",
            }}
          >
            {checklist.percent}%
          </span>
        </div>

        <div
          className="w-full h-2 rounded-full overflow-hidden"
          style={{ backgroundColor: "var(--id-surface-subtle)" }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${checklist.percent}%`,
              backgroundColor:
                checklist.percent === 100
                  ? "var(--id-teal)"
                  : "var(--id-primary)",
            }}
          />
        </div>

        <ul className="space-y-2.5 pt-1">
          {checklist.items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 text-xs font-medium"
              style={{
                color: item.done ? "var(--id-text)" : "var(--id-text-muted)",
              }}
            >
              {item.done ? (
                <span className="text-emerald-500 shrink-0">
                  <CheckCircleIcon className="w-4 h-4" />
                </span>
              ) : (
                <span
                  className="w-4 h-4 flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: "var(--id-border)" }}
                  />
                </span>
              )}
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border p-5 shadow-sm space-y-3" style={CARD_STYLE}>
        <div
          className="text-xs font-bold uppercase tracking-wider"
          style={{ color: "var(--id-text-muted)" }}
        >
          Publikasi Produk
        </div>

        <button
          type="submit"
          disabled={savingStatus !== null}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
          style={{
            backgroundColor: "var(--id-primary)",
            color: "var(--id-on-primary)",
          }}
        >
          {savingStatus === "published" ? (
            <SpinnerIcon className="w-4 h-4 animate-spin" />
          ) : null}
          Terbitkan Produk
        </button>

        <button
          type="button"
          disabled={savingStatus !== null}
          onClick={onSaveDraft}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors hover:opacity-85 disabled:opacity-60"
          style={{
            backgroundColor: "var(--id-surface-subtle)",
            borderColor: "var(--id-border)",
            color: "var(--id-text)",
          }}
        >
          {savingStatus === "draft" ? (
            <SpinnerIcon className="w-4 h-4 animate-spin" />
          ) : null}
          Simpan sebagai Draft
        </button>

        <button
          type="button"
          disabled={savingStatus !== null}
          onClick={onCancel}
          className="w-full inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold transition-colors hover:underline"
          style={{ color: "var(--id-text-muted)" }}
        >
          Batal
        </button>

        {!isEdit ? (
          <p
            className="text-[11px] leading-relaxed pt-2 border-t"
            style={{
              borderColor: "var(--id-border)",
              color: "var(--id-text-muted)",
            }}
          >
            Saluran penjualan dan profil pengiriman bawaan otomatis terhubung saat produk disimpan.
          </p>
        ) : null}
      </div>
    </div>
  )
}

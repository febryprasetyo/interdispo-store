import { formatRupiah } from "../../lib/format"
import { PlusIcon, SectionCard, ToggleSwitch, TrashIcon } from "../ui"
import {
  INPUT_CLASS_NAME,
  INPUT_STYLE,
  LABEL_CLASS_NAME,
  SURFACE_INPUT_STYLE,
  parseIntOrZero,
  validateCompareAtPrice,
} from "./constants"
import type {
  InventoryItemOption,
  ProductFormFields,
  UpdateProductField,
  VariantRow,
} from "./types"

export interface VariantsPricingSectionProps {
  fields: ProductFormFields
  onFieldChange: UpdateProductField
  multiVariant: boolean
  onToggleMultiVariant: (checked: boolean) => void
  inventorySearch: string
  onInventorySearchChange: (value: string) => void
  inventoryItems: InventoryItemOption[]
  filteredInventory: InventoryItemOption[]
  variantRows: VariantRow[]
  onUpdateVariantRow: (localId: string, patch: Partial<VariantRow>) => void
  onAddVariantRow: () => void
  onRemoveVariantRow: (localId: string) => void
}

export function VariantsPricingSection({
  fields,
  onFieldChange,
  multiVariant,
  onToggleMultiVariant,
  inventorySearch,
  onInventorySearchChange,
  inventoryItems,
  filteredInventory,
  variantRows,
  onUpdateVariantRow,
  onAddVariantRow,
  onRemoveVariantRow,
}: VariantsPricingSectionProps) {
  const singleCompareCheck = validateCompareAtPrice(fields.singlePrice, fields.compareAtPrice)
  const dimensionFields: Array<{
    key: "weight" | "lengthCm" | "widthCm" | "heightCm"
    label: string
    placeholder: string
    step: string
  }> = [
    { key: "weight", label: "Berat (gram)", placeholder: "cth: 250", step: "1" },
    { key: "lengthCm", label: "Panjang (cm)", placeholder: "cth: 20", step: "0.1" },
    { key: "widthCm", label: "Lebar (cm)", placeholder: "cth: 14", step: "0.1" },
    { key: "heightCm", label: "Tinggi (cm)", placeholder: "cth: 10", step: "0.1" },
  ]

  return (
    <>
      <SectionCard
        number={3}
        title="Harga, SKU & Varian"
        subtitle="Atur harga jual Rupiah dan kode SKU produk, atau aktifkan beberapa varian ukuran/kemasan."
      >
        <div className="space-y-5">
          {!multiVariant ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
                    Harga Jual (Rp) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      Rp
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={fields.singlePrice}
                      onChange={(e) => onFieldChange("singlePrice", e.target.value)}
                      placeholder="45000"
                      className={`${INPUT_CLASS_NAME} pl-9 font-mono`}
                      style={INPUT_STYLE}
                    />
                  </div>
                  {parseIntOrZero(fields.singlePrice) > 0 ? (
                    <p className="text-[11px] mt-1 font-medium" style={{ color: "var(--id-teal)" }}>
                      Tampil di toko: {formatRupiah(parseIntOrZero(fields.singlePrice))}
                    </p>
                  ) : null}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold" style={{ color: "var(--id-text)" }}>
                      Harga Coret / Sebelum Diskon{" "}
                      <span className="font-normal" style={{ color: "var(--id-text-muted)" }}>
                        (Opsional)
                      </span>
                    </label>
                    {singleCompareCheck.discountPercent > 0 ? (
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full border"
                        style={{
                          backgroundColor: "var(--id-badge-teal-bg)",
                          borderColor: "var(--id-badge-teal-border)",
                          color: "var(--id-teal)",
                        }}
                      >
                        Hemat {singleCompareCheck.discountPercent}%
                      </span>
                    ) : null}
                  </div>
                  <div className="relative">
                    <span
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold"
                      style={{ color: "var(--id-text-muted)" }}
                    >
                      Rp
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={fields.compareAtPrice}
                      onChange={(e) => onFieldChange("compareAtPrice", e.target.value)}
                      placeholder="55000"
                      className={`${INPUT_CLASS_NAME} pl-9 font-mono`}
                      style={{
                        ...INPUT_STYLE,
                        borderColor: !singleCompareCheck.isValid ? "#ef4444" : "var(--id-border)",
                      }}
                    />
                  </div>
                  {!singleCompareCheck.isValid && singleCompareCheck.error ? (
                    <p className="text-[11px] mt-1 font-medium text-red-500">
                      {singleCompareCheck.error}
                    </p>
                  ) : singleCompareCheck.compareNum > 0 ? (
                    <p className="text-[11px] mt-1 font-medium line-through" style={{ color: "var(--id-text-muted)" }}>
                      Harga awal: {formatRupiah(singleCompareCheck.compareNum)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div
                className="rounded-xl border p-4 space-y-3"
                style={{ backgroundColor: "var(--id-surface-subtle)", borderColor: "var(--id-border)" }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <label className="text-xs font-bold" style={{ color: "var(--id-heading)" }}>
                    Kode SKU Produk
                  </label>
                  <div className="inline-flex rounded-lg border p-0.5" style={SURFACE_INPUT_STYLE}>
                    {(["manual", "inventory"] as const).map((modeKey) => (
                      <button
                        key={modeKey}
                        type="button"
                        onClick={() => onFieldChange("singleSkuMode", modeKey)}
                        className="px-3 py-1 rounded-md text-xs font-semibold transition-colors"
                        style={
                          fields.singleSkuMode === modeKey
                            ? { backgroundColor: "var(--id-primary)", color: "var(--id-on-primary)" }
                            : { color: "var(--id-text-muted)" }
                        }
                      >
                        {modeKey === "manual" ? "Input Manual" : "Pilih dari Stok Gudang"}
                      </button>
                    ))}
                  </div>
                </div>

                {fields.singleSkuMode === "manual" ? (
                  <input
                    type="text"
                    value={fields.singleSku}
                    onChange={(e) => onFieldChange("singleSku", e.target.value)}
                    placeholder="cth: IDP-RSP-001"
                    className={`${INPUT_CLASS_NAME} font-mono`}
                    style={SURFACE_INPUT_STYLE}
                  />
                ) : (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={inventorySearch}
                      onChange={(e) => onInventorySearchChange(e.target.value)}
                      placeholder="Cari SKU atau nama item di stok gudang..."
                      className={INPUT_CLASS_NAME}
                      style={SURFACE_INPUT_STYLE}
                    />
                    <select
                      value={fields.singleSku}
                      onChange={(e) => onFieldChange("singleSku", e.target.value)}
                      className={`${INPUT_CLASS_NAME} font-mono`}
                      style={SURFACE_INPUT_STYLE}
                    >
                      <option value="">— Pilih SKU dari Stok Gudang —</option>
                      {filteredInventory.map((inv) => (
                        <option key={inv.id} value={inv.sku || ""}>
                          {inv.sku}
                          {inv.title ? ` — ${inv.title}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </>
          ) : null}

          <ToggleSwitch
            checked={multiVariant}
            onChange={onToggleMultiVariant}
            label="Produk ini memiliki beberapa varian (Ukuran / Kemasan)"
            description="Aktifkan jika produk dijual dalam beberapa pilihan seperti ukuran S/M/L, volume ml, atau isi kemasan berbeda."
          />

          {multiVariant ? (
            <div className="space-y-4">
              <div>
                <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
                  Nama Atribut Varian
                </label>
                <input
                  type="text"
                  value={fields.optionTitle}
                  onChange={(e) => onFieldChange("optionTitle", e.target.value)}
                  placeholder="cth: Ukuran / Kemasan"
                  className={`${INPUT_CLASS_NAME} max-w-md`}
                  style={INPUT_STYLE}
                />
              </div>

              <div className="space-y-3">
                {variantRows.map((row, idx) => {
                  const rowCheck = validateCompareAtPrice(row.price, row.compareAtPrice)
                  return (
                    <div
                      key={row.localId}
                      className="rounded-xl border p-3.5 space-y-2"
                      style={{
                        backgroundColor: "var(--id-surface-subtle)",
                        borderColor: !rowCheck.isValid ? "#ef4444" : "var(--id-border)",
                      }}
                    >
                      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_145px_155px_auto] gap-3 items-end">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1" style={{ color: "var(--id-text-muted)" }}>
                            Nama Varian #{idx + 1}
                          </label>
                          <input
                            type="text"
                            value={row.title}
                            onChange={(e) => onUpdateVariantRow(row.localId, { title: e.target.value })}
                            placeholder="cth: Dewasa / 3 ml"
                            className={INPUT_CLASS_NAME}
                            style={SURFACE_INPUT_STYLE}
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-semibold" style={{ color: "var(--id-text-muted)" }}>
                              SKU Varian
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateVariantRow(row.localId, {
                                  skuMode: row.skuMode === "manual" ? "inventory" : "manual",
                                })
                              }
                              className="text-[11px] font-semibold hover:underline"
                              style={{ color: "var(--id-primary)" }}
                            >
                              {row.skuMode === "manual" ? "Pilih dari Stok" : "Input Manual"}
                            </button>
                          </div>
                          {row.skuMode === "manual" ? (
                            <input
                              type="text"
                              value={row.sku}
                              onChange={(e) => onUpdateVariantRow(row.localId, { sku: e.target.value })}
                              placeholder="cth: IDP-RSP-001-L"
                              className={`${INPUT_CLASS_NAME} font-mono`}
                              style={SURFACE_INPUT_STYLE}
                            />
                          ) : (
                            <select
                              value={row.sku}
                              onChange={(e) => onUpdateVariantRow(row.localId, { sku: e.target.value })}
                              className={`${INPUT_CLASS_NAME} font-mono`}
                              style={SURFACE_INPUT_STYLE}
                            >
                              <option value="">— Pilih SKU Gudang —</option>
                              {inventoryItems.map((inv) => (
                                <option key={inv.id} value={inv.sku || ""}>
                                  {inv.sku}
                                  {inv.title ? ` — ${inv.title}` : ""}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold mb-1" style={{ color: "var(--id-text-muted)" }}>
                            Harga Jual (Rp) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={100}
                            value={row.price}
                            onChange={(e) => onUpdateVariantRow(row.localId, { price: e.target.value })}
                            placeholder="45000"
                            className={`${INPUT_CLASS_NAME} font-mono`}
                            style={SURFACE_INPUT_STYLE}
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <label className="text-[11px] font-semibold truncate" style={{ color: "var(--id-text-muted)" }}>
                              Harga Coret (Rp)
                            </label>
                            {rowCheck.discountPercent > 0 ? (
                              <span
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded-full border shrink-0"
                                style={{
                                  backgroundColor: "var(--id-badge-teal-bg)",
                                  borderColor: "var(--id-badge-teal-border)",
                                  color: "var(--id-teal)",
                                }}
                              >
                                -{rowCheck.discountPercent}%
                              </span>
                            ) : null}
                          </div>
                          <input
                            type="number"
                            min={0}
                            step={100}
                            value={row.compareAtPrice}
                            onChange={(e) =>
                              onUpdateVariantRow(row.localId, { compareAtPrice: e.target.value })
                            }
                            placeholder="55000"
                            className={`${INPUT_CLASS_NAME} font-mono`}
                            style={{
                              ...SURFACE_INPUT_STYLE,
                              borderColor: !rowCheck.isValid ? "#ef4444" : "var(--id-border)",
                            }}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveVariantRow(row.localId)}
                          disabled={variantRows.length <= 1}
                          className="h-9 px-2.5 rounded-lg border text-red-500 hover:bg-red-500/10 disabled:opacity-40 transition-colors flex items-center justify-center"
                          style={{ borderColor: "var(--id-border)" }}
                          title="Hapus varian"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>

                      {!rowCheck.isValid && rowCheck.error ? (
                        <p className="text-[11px] font-medium text-red-500">{rowCheck.error}</p>
                      ) : null}
                    </div>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={onAddVariantRow}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors hover:opacity-85"
                style={{
                  backgroundColor: "var(--id-tint)",
                  borderColor: "var(--id-badge-blue-border)",
                  color: "var(--id-primary)",
                }}
              >
                <PlusIcon className="w-3.5 h-3.5" />
                Tambah Varian
              </button>
            </div>
          ) : null}
        </div>
      </SectionCard>

      <SectionCard
        number={4}
        title="Berat & Dimensi Pengiriman"
        subtitle="Digunakan untuk perhitungan ongkos kirim otomatis kurir Biteship (JNE, J&T, SiCepat, Instant)."
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {dimensionFields.map((field) => (
            <div key={field.key}>
              <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
                {field.label}
              </label>
              <input
                type="number"
                min={0}
                step={field.step}
                value={fields[field.key]}
                onChange={(e) => onFieldChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                className={`${INPUT_CLASS_NAME} font-mono`}
                style={INPUT_STYLE}
              />
            </div>
          ))}
        </div>
      </SectionCard>
    </>
  )
}

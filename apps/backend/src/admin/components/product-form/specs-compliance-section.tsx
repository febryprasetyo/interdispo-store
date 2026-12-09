import type { Dispatch, SetStateAction } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import {
  ArrowUpRightOnBox,
  PlusIcon,
  SectionCard,
  SpinnerIcon,
  ToggleSwitch,
  TrashIcon,
} from "../ui"
import {
  INPUT_CLASS_NAME,
  INPUT_STYLE,
  LABEL_CLASS_NAME,
  SURFACE_INPUT_STYLE,
} from "./constants"
import type {
  MasterAkdRecord,
  ProductCategoryOption,
  ProductCollectionOption,
  ProductFormFields,
  QuickAkdState,
  SpecRow,
  UpdateProductField,
} from "./types"

export interface SpecsComplianceSectionProps {
  fields: ProductFormFields
  onFieldChange: UpdateProductField
  categories: ProductCategoryOption[]
  collections: ProductCollectionOption[]
  akdOptions: MasterAkdRecord[]
  sterilityOptions: string[]
  quickAkd: QuickAkdState
  onQuickAkdChange: Dispatch<SetStateAction<QuickAkdState>>
  onQuickAddAkd: () => void
  specs: SpecRow[]
  onUpdateSpecRow: (localId: string, patch: Partial<SpecRow>) => void
  onAddSpecRow: () => void
  onRemoveSpecRow: (localId: string) => void
}

export function SpecsComplianceSection({
  fields,
  onFieldChange,
  categories,
  collections,
  akdOptions,
  sterilityOptions,
  quickAkd,
  onQuickAkdChange,
  onQuickAddAkd,
  specs,
  onUpdateSpecRow,
  onAddSpecRow,
  onRemoveSpecRow,
}: SpecsComplianceSectionProps) {
  const patchQuickAkd = (patch: Partial<QuickAkdState>) =>
    onQuickAkdChange((prev) => ({ ...prev, ...patch }))

  return (
    <>
      <SectionCard
        number={5}
        title="Kategori & Legalitas Produk"
        subtitle="Kelompokkan produk ke etalase dan lengkapi data Izin Edar Kemenkes RI (AKD/AKL)."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
                Kategori Produk
              </label>
              <select
                value={fields.categoryId}
                onChange={(e) => onFieldChange("categoryId", e.target.value)}
                className={INPUT_CLASS_NAME}
                style={INPUT_STYLE}
              >
                <option value="">— Pilih Kategori Produk —</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
                Koleksi{" "}
                <span className="font-normal" style={{ color: "var(--id-text-muted)" }}>
                  (Opsional)
                </span>
              </label>
              <select
                value={fields.collectionId}
                onChange={(e) => onFieldChange("collectionId", e.target.value)}
                className={INPUT_CLASS_NAME}
                style={INPUT_STYLE}
              >
                <option value="">— Tanpa Koleksi —</option>
                {collections.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ToggleSwitch
            checked={fields.discountable}
            onChange={(checked) => onFieldChange("discountable", checked)}
            label="Bisa Menggunakan Promo / Diskon"
            description="Izinkan produk ini menerima potongan kode voucher atau promo otomatis saat checkout."
          />

          <div
            className="rounded-xl border p-4 space-y-3"
            style={{ backgroundColor: "var(--id-surface-subtle)", borderColor: "var(--id-border)" }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <label className="text-xs font-bold" style={{ color: "var(--id-heading)" }}>
                Nomor Izin Edar Kemenkes (AKD/AKL)
              </label>
              <button
                type="button"
                onClick={() =>
                  onQuickAkdChange((prev) => ({
                    ...prev,
                    open: !prev.open,
                    name: prev.name || fields.title,
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                style={{ color: "var(--id-teal)" }}
              >
                <PlusIcon className="w-3.5 h-3.5" />
                {quickAkd.open ? "Tutup Form Tambah Cepat" : "+ Tambah Cepat AKD/AKL"}
              </button>
            </div>

            <select
              value={fields.nieAkdAkl}
              onChange={(e) => onFieldChange("nieAkdAkl", e.target.value)}
              className={`${INPUT_CLASS_NAME} font-mono`}
              style={SURFACE_INPUT_STYLE}
            >
              <option value="">— Pilih Nomor Izin Edar (AKD/AKL) —</option>
              {fields.nieAkdAkl && !akdOptions.some((a) => a.nomor_izin === fields.nieAkdAkl) ? (
                <option value={fields.nieAkdAkl}>{fields.nieAkdAkl} (Tersimpan)</option>
              ) : null}
              {akdOptions.map((akd) => (
                <option key={akd.id} value={akd.nomor_izin}>
                  {akd.nomor_izin} — {akd.nama_produk} ({akd.jenis})
                </option>
              ))}
            </select>

            {quickAkd.open ? (
              <div
                className="rounded-lg border p-3.5 space-y-3 mt-2"
                style={{ backgroundColor: "var(--id-surface)", borderColor: "var(--id-badge-teal-border)" }}
              >
                <div className="text-xs font-bold" style={{ color: "var(--id-teal)" }}>
                  Tambah Nomor Izin Edar Baru ke Master AKD/AKL
                </div>

                {quickAkd.error ? (
                  <div className="text-xs text-red-500 font-medium">{quickAkd.error}</div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: "var(--id-text-muted)" }}>
                      Nomor Izin Edar *
                    </label>
                    <input
                      type="text"
                      value={quickAkd.number}
                      onChange={(e) => patchQuickAkd({ number: e.target.value })}
                      placeholder="cth: AKD 20403310123"
                      className={`${INPUT_CLASS_NAME} font-mono`}
                      style={INPUT_STYLE}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: "var(--id-text-muted)" }}>
                      Jenis *
                    </label>
                    <select
                      value={quickAkd.jenis}
                      onChange={(e) =>
                        patchQuickAkd({ jenis: e.target.value === "AKL" ? "AKL" : "AKD" })
                      }
                      className={INPUT_CLASS_NAME}
                      style={INPUT_STYLE}
                    >
                      <option value="AKD">AKD (Dalam Negeri)</option>
                      <option value="AKL">AKL (Luar Negeri)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: "var(--id-text-muted)" }}>
                      Nama Produk di Sertifikat *
                    </label>
                    <input
                      type="text"
                      value={quickAkd.name}
                      onChange={(e) => patchQuickAkd({ name: e.target.value })}
                      placeholder="cth: Nebulizer Mask Dewasa"
                      className={INPUT_CLASS_NAME}
                      style={INPUT_STYLE}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: "var(--id-text-muted)" }}>
                      Masa Berlaku (Opsional)
                    </label>
                    <input
                      type="date"
                      value={quickAkd.expiry}
                      onChange={(e) => patchQuickAkd({ expiry: e.target.value })}
                      className={INPUT_CLASS_NAME}
                      style={INPUT_STYLE}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => patchQuickAkd({ open: false })}
                    className="px-3 py-1.5 rounded-lg border text-xs font-semibold"
                    style={{ borderColor: "var(--id-border)", color: "var(--id-text-muted)" }}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={quickAkd.saving}
                    onClick={onQuickAddAkd}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-opacity disabled:opacity-60"
                    style={{ backgroundColor: "var(--id-teal)", color: "#ffffff" }}
                  >
                    {quickAkd.saving ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : null}
                    Simpan &amp; Pilih
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
                Brand / Merek
              </label>
              <input
                type="text"
                value={fields.brand}
                onChange={(e) => onFieldChange("brand", e.target.value)}
                placeholder="INTERDISPO"
                className={INPUT_CLASS_NAME}
                style={INPUT_STYLE}
              />
            </div>

            <div>
              <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
                Satuan Kemasan
              </label>
              <input
                type="text"
                value={fields.kemasanUnit}
                onChange={(e) => onFieldChange("kemasanUnit", e.target.value)}
                placeholder="cth: Box isi 50 pcs / Pcs (Set Lengkap)"
                className={INPUT_CLASS_NAME}
                style={INPUT_STYLE}
              />
            </div>

            <div>
              <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
                Status Sterilitas
              </label>
              <select
                value={fields.sterilitas}
                onChange={(e) => onFieldChange("sterilitas", e.target.value)}
                className={INPUT_CLASS_NAME}
                style={INPUT_STYLE}
              >
                {sterilityOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
                Material / Bahan
              </label>
              <input
                type="text"
                value={fields.material}
                onChange={(e) => onFieldChange("material", e.target.value)}
                placeholder="cth: Medical Grade PVC (DEHP-Free)"
                className={INPUT_CLASS_NAME}
                style={INPUT_STYLE}
              />
            </div>
          </div>

          <ToggleSwitch
            checked={fields.requiresUnboxingVideo}
            onChange={(checked) => onFieldChange("requiresUnboxingVideo", checked)}
            label="Wajib Video Unboxing"
            description="Tampilkan lencana syarat video unboxing tanpa jeda untuk klaim garansi di halaman produk."
          />
        </div>
      </SectionCard>

      <SectionCard
        number={6}
        title="Spesifikasi Teknis Produk"
        subtitle="Tabel spesifikasi teknis yang ditampilkan pada halaman detail produk."
      >
        <div className="space-y-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold" style={{ color: "var(--id-heading)" }}>
                Tabel Spesifikasi Tambahan
              </label>
              <button
                type="button"
                onClick={onAddSpecRow}
                className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: "var(--id-primary)" }}
              >
                <PlusIcon className="w-3.5 h-3.5" />
                Tambah Baris Spesifikasi
              </button>
            </div>

            <div className="space-y-2">
              {specs.map((row) => (
                <div
                  key={row.localId}
                  className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] gap-2 items-center"
                >
                  <input
                    type="text"
                    value={row.label}
                    onChange={(e) => onUpdateSpecRow(row.localId, { label: e.target.value })}
                    placeholder="cth: Kapasitas Cup Obat"
                    className={INPUT_CLASS_NAME}
                    style={INPUT_STYLE}
                  />
                  <input
                    type="text"
                    value={row.value}
                    onChange={(e) => onUpdateSpecRow(row.localId, { value: e.target.value })}
                    placeholder="cth: 8 ml (Anti-Tumpah)"
                    className={INPUT_CLASS_NAME}
                    style={INPUT_STYLE}
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveSpecRow(row.localId)}
                    className="h-9 px-2.5 rounded-lg border text-red-500 hover:bg-red-500/10 transition-colors flex items-center justify-center"
                    style={{ borderColor: "var(--id-border)" }}
                    title="Hapus baris"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div
            className="rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              borderColor: "var(--id-border)",
            }}
          >
            <div className="space-y-1 text-xs" style={{ color: "var(--id-text-muted)" }}>
              <div className="font-semibold" style={{ color: "var(--id-heading)" }}>
                Panduan Penyimpanan &amp; Kebijakan Garansi Dikelola Global
              </div>
              <p className="leading-relaxed">
                Konten{" "}
                <strong style={{ color: "var(--id-text)" }}>Tab: Panduan Penyimpanan</strong> dan{" "}
                <strong style={{ color: "var(--id-text)" }}>Tab: Garansi &amp; Video Unboxing</strong>{" "}
                kini dikelola secara global untuk seluruh produk di{" "}
                <strong style={{ color: "var(--id-text)" }}>
                  Konten Storefront &rarr; Brand, Footer &amp; Kebijakan (Tab Kebijakan &amp; WhatsApp)
                </strong>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateAdmin("/app/cms/store-settings")}
              className="inline-flex items-center gap-1.5 shrink-0 px-3 py-2 rounded-lg border text-xs font-semibold transition-opacity hover:opacity-85"
              style={{
                borderColor: "var(--id-primary)",
                color: "var(--id-primary)",
                backgroundColor: "var(--id-surface)",
              }}
            >
              Buka Pengaturan Kebijakan
              <ArrowUpRightOnBox className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </SectionCard>
    </>
  )
}

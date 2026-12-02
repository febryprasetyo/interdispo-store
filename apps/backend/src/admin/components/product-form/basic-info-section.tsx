import { SectionCard } from "../ui"
import { INPUT_CLASS_NAME, INPUT_STYLE, LABEL_CLASS_NAME } from "./constants"
import type { ProductFormFields, UpdateProductField } from "./types"

export interface BasicInfoSectionProps {
  fields: ProductFormFields
  onFieldChange: UpdateProductField
  onTitleChange: (value: string) => void
  onHandleChange: (value: string) => void
}

export function BasicInfoSection({
  fields,
  onFieldChange,
  onTitleChange,
  onHandleChange,
}: BasicInfoSectionProps) {
  return (
    <SectionCard
      number={1}
      title="Informasi Dasar"
      subtitle="Nama produk, ringkasan singkat, alamat URL storefront, dan deskripsi lengkap."
    >
      <div className="space-y-4">
        <div>
          <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
            Nama Produk <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={fields.title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="cth: Nebulizer Mask Dewasa Set Lengkap"
            className={INPUT_CLASS_NAME}
            style={INPUT_STYLE}
          />
        </div>

        <div>
          <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
            Nama Singkat{" "}
            <span className="font-normal" style={{ color: "var(--id-text-muted)" }}>
              (Opsional)
            </span>
          </label>
          <input
            type="text"
            maxLength={80}
            value={fields.shortName}
            onChange={(e) => onFieldChange("shortName", e.target.value)}
            placeholder={fields.title || "cth: Nebulizer Mask Dewasa"}
            className={INPUT_CLASS_NAME}
            style={INPUT_STYLE}
          />
          <p className="text-[11px] mt-1" style={{ color: "var(--id-text-muted)" }}>
            Ditampilkan pada kartu produk dan hasil pencarian storefront. Kosongkan untuk memakai nama produk.
          </p>
        </div>

        <div>
          <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
            Subtitle{" "}
            <span className="font-normal" style={{ color: "var(--id-text-muted)" }}>
              (Opsional)
            </span>
          </label>
          <input
            type="text"
            value={fields.subtitle}
            onChange={(e) => onFieldChange("subtitle", e.target.value)}
            placeholder="cth: Set lengkap cup obat 8ml & selang 2 meter • Kemenkes AKD"
            className={INPUT_CLASS_NAME}
            style={INPUT_STYLE}
          />
        </div>

        <div>
          <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
            Slug URL Produk
          </label>
          <input
            type="text"
            value={fields.handle}
            onChange={(e) => onHandleChange(e.target.value)}
            placeholder="cth: nebulizer-mask-dewasa-set-lengkap"
            className={`${INPUT_CLASS_NAME} font-mono`}
            style={INPUT_STYLE}
          />
          <p className="text-[11px] mt-1 font-mono" style={{ color: "var(--id-text-muted)" }}>
            Pratinjau URL:{" "}
            <span style={{ color: "var(--id-primary)" }}>
              interdispo.id/products/{fields.handle || "slug-produk"}
            </span>
          </p>
        </div>

        <div>
          <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
            Deskripsi Produk
          </label>
          <textarea
            rows={4}
            value={fields.description}
            onChange={(e) => onFieldChange("description", e.target.value)}
            placeholder="Jelaskan kegunaan klinis, keunggulan bahan, kelengkapan isi paket, dan panduan singkat pemakaian produk..."
            className={INPUT_CLASS_NAME}
            style={INPUT_STYLE}
          />
        </div>
      </div>
    </SectionCard>
  )
}

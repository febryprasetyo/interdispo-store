import { SectionCard } from "../ui"
import { INPUT_CLASS_NAME, INPUT_STYLE, LABEL_CLASS_NAME } from "./constants"
import type { ProductFormFields, UpdateProductField } from "./types"

export const SEO_TITLE_MAX = 70
export const SEO_DESCRIPTION_MAX = 160

export interface SeoSectionProps {
  fields: ProductFormFields
  onFieldChange: UpdateProductField
}

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
      {length}/{max}
    </span>
  )
}

export function SeoSection({ fields, onFieldChange }: SeoSectionProps) {
  return (
    <SectionCard
      title="SEO & Pencarian"
      subtitle="Judul dan deskripsi yang tampil di hasil Google dan pratinjau tautan."
    >
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
              Judul SEO
            </label>
            <Counter length={fields.seoTitle.length} max={SEO_TITLE_MAX} />
          </div>
          <input
            type="text"
            maxLength={SEO_TITLE_MAX}
            value={fields.seoTitle}
            onChange={(e) => onFieldChange("seoTitle", e.target.value)}
            placeholder={fields.title || "cth: Masker Medis 3-Ply Earloop Box 50"}
            className={INPUT_CLASS_NAME}
            style={INPUT_STYLE}
          />
          <p className="text-[11px] mt-1" style={{ color: "var(--id-text-muted)" }}>
            Nama toko ditambahkan otomatis di akhir judul, jadi tidak perlu ditulis.
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className={LABEL_CLASS_NAME} style={{ color: "var(--id-text)" }}>
              Deskripsi SEO
            </label>
            <Counter length={fields.seoDescription.length} max={SEO_DESCRIPTION_MAX} />
          </div>
          <textarea
            rows={3}
            maxLength={SEO_DESCRIPTION_MAX}
            value={fields.seoDescription}
            onChange={(e) => onFieldChange("seoDescription", e.target.value)}
            className={INPUT_CLASS_NAME}
            style={INPUT_STYLE}
          />
          <p className="text-[11px] mt-1" style={{ color: "var(--id-text-muted)" }}>
            Kosongkan untuk memakai judul &amp; deskripsi otomatis.
          </p>
        </div>
      </div>
    </SectionCard>
  )
}

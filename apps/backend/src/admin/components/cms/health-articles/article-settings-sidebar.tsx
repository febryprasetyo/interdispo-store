import { useState } from "react"
import type { CmsArticleUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsColorField,
  CmsFieldShell,
  CmsImageField,
  CmsProductPickerModal,
  CmsSelectField,
  CmsTextField,
  usePickedProducts,
} from "../shared"
import { ARTICLE_TAG_COLORS } from "./article-form-utils"

interface Props {
  form: CmsArticleUpsertPayload
  disabled: boolean
  set: (patch: Partial<CmsArticleUpsertPayload>) => void
}

export function ArticleSettingsSidebar({ form, disabled, set }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const related = usePickedProducts(form.relatedProductIds)

  return (
    <>
      <SectionCard title="Publikasi" subtitle={`Perkiraan waktu baca ${form.readTimeMinutes} menit.`}>
        <div className="flex flex-col gap-3">
          <CmsSelectField
            label="Status"
            value={form.status}
            disabled={disabled}
            options={[
              { value: "draft", label: "Draf (tidak tampil)" },
              { value: "published", label: "Terbit" },
            ]}
            onChange={(v) => set({ status: v })}
          />
          <ToggleSwitch
            label="Unggulan di Beranda"
            description="Diutamakan di bagian Berita & Edukasi beranda (maks. 3)."
            checked={form.isFeatured}
            disabled={disabled}
            onChange={(v) => set({ isFeatured: v })}
          />
          <div className="grid grid-cols-2 gap-3">
            <CmsTextField label="Penulis" value={form.authorName} maxLength={80} disabled={disabled} onChange={(v) => set({ authorName: v })} />
            <CmsTextField label="Urutan" type="number" value={String(form.sortOrder)} disabled={disabled} onChange={(v) => set({ sortOrder: Math.max(0, Number(v) || 0) })} />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Tag & Sampul">
        <div className="flex flex-col gap-3">
          <CmsTextField label="Tag" value={form.tag} maxLength={40} disabled={disabled} onChange={(v) => set({ tag: v.toUpperCase() })} />
          <CmsColorField label="Warna Badge Tag" value={form.tagColor} presets={ARTICLE_TAG_COLORS} disabled={disabled} onChange={(v) => set({ tagColor: v })} />
          <CmsImageField label="Gambar Sampul" value={form.coverImage} sizeGuide="1200 x 675 px (16:9)" aspectRatio="16 / 9" disabled={disabled} onChange={(v) => set({ coverImage: v })} />
        </div>
      </SectionCard>

      <SectionCard title="Produk Medis Terkait" subtitle="Maksimal 4 produk tampil di akhir artikel.">
        <CmsFieldShell label="Produk">
          <div className="flex flex-col gap-1.5">
            {related.map((p) => (
              <div key={p.id} className="flex items-center gap-2 text-xs" style={{ color: "var(--id-text)" }}>
                <img src={p.imageUrl} alt="" className="w-8 h-8 rounded object-cover" />
                <span className="truncate">{p.title}</span>
              </div>
            ))}
            <button
              type="button"
              disabled={disabled}
              onClick={() => setPickerOpen(true)}
              className="self-start px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45"
              style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)", border: "1px solid var(--id-badge-blue-border)" }}
            >
              {form.relatedProductIds.length ? `Ubah Produk (${form.relatedProductIds.length})` : "Pilih Produk"}
            </button>
          </div>
        </CmsFieldShell>
      </SectionCard>

      <SectionCard title="SEO & Tautan">
        <div className="flex flex-col gap-3">
          <CmsTextField label="Judul SEO (opsional)" value={form.seoTitle ?? ""} maxLength={160} disabled={disabled} onChange={(v) => set({ seoTitle: v })} />
          <CmsTextField label="Deskripsi SEO (opsional)" multiline rows={3} value={form.seoDescription ?? ""} maxLength={320} disabled={disabled} onChange={(v) => set({ seoDescription: v })} />
          <CmsTextField
            label="Tautan Eksternal (opsional)"
            href
            optional
            mono
            value={form.externalHref ?? ""}
            disabled={disabled}
            hint="Jika diisi, kartu artikel langsung membuka tautan ini."
            onChange={(v) => set({ externalHref: v })}
          />
        </div>
      </SectionCard>

      <CmsProductPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        selectedIds={form.relatedProductIds}
        maxItems={4}
        title="Produk Terkait Artikel"
        onConfirm={(ids) => set({ relatedProductIds: ids })}
      />
    </>
  )
}

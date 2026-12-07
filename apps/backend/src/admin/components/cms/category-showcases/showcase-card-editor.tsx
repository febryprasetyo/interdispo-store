import { useState } from "react"
import { ToggleSwitch } from "../../ui"
import {
  type CategoryShowcaseConfigItem,
  type CmsLookupCategory,
  CmsFieldShell,
  CmsImageField,
  CmsProductPickerModal,
  CmsSelectField,
  CmsTextField,
  cmsInputClass,
  cmsInputStyle,
  usePickedProducts,
} from "../shared"
import { SHOWCASE_VARIANT_DEFAULTS } from "./showcase-colors"
import { ShowcaseLinkEditor } from "./showcase-link-editor"

interface Props {
  item: CategoryShowcaseConfigItem
  categories: CmsLookupCategory[]
  disabled: boolean
  onPatch: (patch: Partial<CategoryShowcaseConfigItem>) => void
}

type ColorKey = "kikerColor" | "titleColor" | "buttonBgColor" | "buttonTextColor"

/** Hex color input that can be cleared back to the variant default (null). */
function OptionalColorField(props: { label: string; value: string | null | undefined; fallback: string; disabled: boolean; onChange: (v: string | null) => void }) {
  const { label, value, fallback, disabled, onChange } = props
  const effective = value || fallback
  const invalid = Boolean(value) && !/^#[0-9a-fA-F]{6}$/.test(value ?? "")
  return (
    <CmsFieldShell label={label} error={invalid ? "Format hex 6 digit" : null} hint={value ? "Warna kustom" : `Ikuti varian (${fallback})`}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(effective) ? effective : "#ffffff"}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-9 h-9 rounded-md cursor-pointer disabled:cursor-not-allowed"
          style={{ border: "1px solid var(--id-border)", padding: 2, backgroundColor: "var(--id-surface)" }}
        />
        <input
          value={value ?? ""}
          placeholder={fallback}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.trim() ? e.target.value.trim() : null)}
          className={`${cmsInputClass} font-mono !w-28`}
          style={cmsInputStyle}
        />
        {value ? (
          <button type="button" disabled={disabled} onClick={() => onChange(null)} className="text-[11px] font-semibold cursor-pointer disabled:opacity-40" style={{ color: "var(--id-primary)" }}>
            Ikuti varian
          </button>
        ) : null}
      </div>
    </CmsFieldShell>
  )
}

export function ShowcaseCardEditor({ item, categories, disabled, onPatch }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const picked = usePickedProducts(item.selectionMode === "manual" ? item.productIds : [])
  const categoryOptions = categories.length
    ? categories.map((c) => ({ value: c.slug, label: c.name }))
    : [{ value: item.categorySlug, label: item.categorySlug }]
  const categoryName = categories.find((c) => c.slug === item.categorySlug)?.name ?? item.categorySlug
  const defaults = SHOWCASE_VARIANT_DEFAULTS[item.variant]
  const setColor = (key: ColorKey, v: string | null) => onPatch({ [key]: v } as Partial<CategoryShowcaseConfigItem>)

  return (
    <div className="flex flex-col gap-3">
      <ToggleSwitch label="Tampilkan etalase" checked={item.isActive} disabled={disabled} onChange={(v) => onPatch({ isActive: v })} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <CmsTextField label="Judul Bagian" value={item.sectionTitle} maxLength={100} disabled={disabled} onChange={(v) => onPatch({ sectionTitle: v })} />
        <CmsSelectField
          label="Kategori Utama"
          value={item.categorySlug}
          disabled={disabled}
          options={categoryOptions}
          hint="Dipakai untuk tautan Lihat Semua dan sumber produk otomatis."
          onChange={(v) => onPatch({ categorySlug: v, sourceCategories: [{ slug: v, limit: 4 }] })}
        />
        <CmsTextField label="Teks Atas Banner" value={item.kiker} maxLength={40} disabled={disabled} onChange={(v) => onPatch({ kiker: v })} />
        <CmsTextField label="Judul Banner" value={item.bannerTitle} maxLength={60} disabled={disabled} onChange={(v) => onPatch({ bannerTitle: v })} />
        <CmsSelectField
          label="Varian Warna Bawaan"
          value={item.variant}
          disabled={disabled}
          options={[
            { value: "blue", label: "Interdispo Blue" },
            { value: "teal", label: "Clinical Teal" },
            { value: "navy", label: "Deep Navy" },
          ]}
          onChange={(v) => onPatch({ variant: v })}
        />
        <CmsSelectField
          label="Sumber Produk"
          value={item.selectionMode}
          disabled={disabled}
          options={[
            { value: "auto_category", label: "Otomatis dari Kategori Utama" },
            { value: "manual", label: "Manual: pilih produk" },
          ]}
          onChange={(v) => onPatch({ selectionMode: v })}
        />
      </div>

      <CmsImageField label="Gambar Banner" value={item.bannerImage} sizeGuide="404 x 232 px" aspectRatio="404 / 232" disabled={disabled} onChange={(v) => onPatch({ bannerImage: v })} />

      <CmsFieldShell label="Warna Teks & Tombol Banner" hint="Kosongkan untuk mengikuti varian. Sesuaikan bila gambar banner terlalu terang atau gelap.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <OptionalColorField label="Warna Teks Atas" value={item.kikerColor} fallback={defaults.kiker} disabled={disabled} onChange={(v) => setColor("kikerColor", v)} />
          <OptionalColorField label="Warna Judul Banner" value={item.titleColor} fallback={defaults.title} disabled={disabled} onChange={(v) => setColor("titleColor", v)} />
          <OptionalColorField label="Warna Latar Tombol" value={item.buttonBgColor} fallback={defaults.buttonBg} disabled={disabled} onChange={(v) => setColor("buttonBgColor", v)} />
          <OptionalColorField label="Warna Teks Tombol" value={item.buttonTextColor} fallback={defaults.buttonText} disabled={disabled} onChange={(v) => setColor("buttonTextColor", v)} />
        </div>
      </CmsFieldShell>

      <ShowcaseLinkEditor item={item} disabled={disabled} onPatch={onPatch} />

      {item.selectionMode === "auto_category" ? (
        <p className="text-xs rounded-lg px-3 py-2" style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)" }}>
          Menampilkan 4 produk terlaris dari kategori <strong>{categoryName}</strong> secara otomatis.
        </p>
      ) : (
        <CmsFieldShell label="Produk Pilihan" hint={`${item.productIds.length}/4 produk dipilih.`}>
          <div className="flex flex-col gap-1.5">
            {picked.map((p) => (
              <span key={p.id} className="text-xs truncate" style={{ color: "var(--id-text)" }}>
                {item.productIds.indexOf(p.id) + 1}. {p.title}
              </span>
            ))}
            <button
              type="button"
              disabled={disabled}
              onClick={() => setPickerOpen(true)}
              className="self-start px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45"
              style={{ backgroundColor: "var(--id-primary)", color: "var(--id-on-primary)" }}
            >
              Pilih Produk
            </button>
          </div>
        </CmsFieldShell>
      )}

      <CmsProductPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        selectedIds={item.productIds}
        maxItems={4}
        title={`Produk untuk ${item.sectionTitle}`}
        onConfirm={(ids) => onPatch({ productIds: ids })}
      />
    </div>
  )
}

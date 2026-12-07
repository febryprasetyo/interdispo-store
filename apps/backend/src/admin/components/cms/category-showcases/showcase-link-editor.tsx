import { ToggleSwitch } from "../../ui"
import { type CategoryShowcaseConfigItem, CmsFieldShell, CmsSelectField, CmsTextField, cmsInputClass, cmsInputStyle } from "../shared"
import {
  SHOWCASE_DEFAULT_CTA_LABEL,
  buildShowcaseFilterUrl,
  isValidShowcaseFilterOverride,
  resolveShowcaseFilterUrl,
} from "../../../../lib/cms/showcase-filter-url"

type FilterParams = NonNullable<CategoryShowcaseConfigItem["filterParams"]>
type SortValue = "popular" | "discount" | "price-asc" | "price-desc"
type IzinValue = "all" | "akd" | "akl"

interface Props {
  item: CategoryShowcaseConfigItem
  disabled: boolean
  onPatch: (patch: Partial<CategoryShowcaseConfigItem>) => void
}

const SORT_OPTIONS: Array<{ value: SortValue; label: string }> = [
  { value: "popular", label: "Terpopuler (bawaan)" },
  { value: "discount", label: "Diskon terbesar" },
  { value: "price-asc", label: "Harga terendah" },
  { value: "price-desc", label: "Harga tertinggi" },
]

const IZIN_OPTIONS: Array<{ value: IzinValue; label: string }> = [
  { value: "all", label: "Semua izin edar" },
  { value: "akd", label: "AKD saja" },
  { value: "akl", label: "AKL saja" },
]

/** Banner button text + "Lihat Semua" link builder (writes optional fields; empty = legacy behavior). */
export function ShowcaseLinkEditor({ item, disabled, onPatch }: Props) {
  const params: FilterParams = item.filterParams ?? {}
  const setParam = (next: Partial<FilterParams>) => onPatch({ filterParams: { ...params, ...next } })
  const override = item.filterUrlOverride ?? ""
  const manual = override !== ""
  const overrideError = manual && !isValidShowcaseFilterOverride(override) ? "Harus diawali /katalog, contoh: /katalog?kategori=masker" : null
  const finalUrl = resolveShowcaseFilterUrl(item)

  return (
    <CmsFieldShell label="Tombol & Tautan Banner" hint="Dipakai tombol banner dan tautan Lihat Semua. Kosongkan untuk mengikuti bawaan.">
      <div className="flex flex-col gap-3">
        <CmsTextField
          label="Teks Tombol Banner"
          value={item.ctaLabel ?? ""}
          placeholder={SHOWCASE_DEFAULT_CTA_LABEL}
          maxLength={30}
          disabled={disabled}
          hint={`Kosong = "${SHOWCASE_DEFAULT_CTA_LABEL}". Ditampilkan huruf kapital.`}
          onChange={(v) => onPatch({ ctaLabel: v === "" ? null : v })}
        />

        <ToggleSwitch
          label="Isi tautan manual"
          checked={manual}
          disabled={disabled}
          onChange={(on) => onPatch({ filterUrlOverride: on ? buildShowcaseFilterUrl(item.categorySlug, params) : null })}
        />

        {manual ? (
          <CmsFieldShell label="Tautan Manual" error={overrideError} hint="Tautan relatif ke halaman katalog.">
            <input
              value={override}
              disabled={disabled}
              maxLength={300}
              onChange={(e) => onPatch({ filterUrlOverride: e.target.value })}
              className={`${cmsInputClass} font-mono`}
              style={cmsInputStyle}
            />
          </CmsFieldShell>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <CmsSelectField
              label="Urutan Produk"
              value={(params.sort ?? "popular") as SortValue}
              disabled={disabled}
              options={SORT_OPTIONS}
              onChange={(v) => setParam({ sort: v === "popular" ? null : v })}
            />
            <CmsSelectField
              label="Izin Edar"
              value={(params.izin ?? "all") as IzinValue}
              disabled={disabled}
              options={IZIN_OPTIONS}
              onChange={(v) => setParam({ izin: v === "all" ? null : v })}
            />
            <CmsTextField
              label="Kata Kunci Awal"
              value={params.q ?? ""}
              maxLength={80}
              optional
              disabled={disabled}
              hint="Opsional, mengisi kolom pencarian katalog."
              onChange={(v) => setParam({ q: v === "" ? null : v })}
            />
            <div className="flex items-end pb-2">
              <ToggleSwitch
                label="Hanya produk tersedia"
                checked={Boolean(params.inStock)}
                disabled={disabled}
                onChange={(v) => setParam({ inStock: v ? true : null })}
              />
            </div>
          </div>
        )}

        <p className="text-xs rounded-lg px-3 py-2 font-mono break-all" style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)" }}>
          {finalUrl}
        </p>
      </div>
    </CmsFieldShell>
  )
}

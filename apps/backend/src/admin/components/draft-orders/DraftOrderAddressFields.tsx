import type { DraftOrderAddress } from "./types"

export interface DraftAddressFormState {
  first_name: string
  last_name: string
  company: string
  phone: string
  address_1: string
  address_2: string
  city: string
  province: string
  postal_code: string
  country_code: string
}

export function createEmptyAddressState(
  address?: DraftOrderAddress | null,
  defaultCountry = "id"
): DraftAddressFormState {
  return {
    first_name: address?.first_name ?? "",
    last_name: address?.last_name ?? "",
    company: address?.company ?? "",
    phone: address?.phone ?? "",
    address_1: address?.address_1 ?? "",
    address_2: address?.address_2 ?? "",
    city: address?.city ?? "",
    province: address?.province ?? "",
    postal_code: address?.postal_code ?? "",
    country_code: (address?.country_code ?? defaultCountry).toLowerCase(),
  }
}

export function hasAddressContent(state: DraftAddressFormState): boolean {
  return Boolean(
    state.first_name.trim() ||
      state.last_name.trim() ||
      state.address_1.trim() ||
      state.city.trim() ||
      state.phone.trim()
  )
}

export function toDraftOrderAddressPayload(
  state: DraftAddressFormState
): DraftOrderAddress | undefined {
  if (!hasAddressContent(state)) return undefined
  return {
    first_name: state.first_name.trim() || undefined,
    last_name: state.last_name.trim() || undefined,
    company: state.company.trim() || undefined,
    phone: state.phone.trim() || undefined,
    address_1: state.address_1.trim() || undefined,
    address_2: state.address_2.trim() || undefined,
    city: state.city.trim() || undefined,
    province: state.province.trim() || undefined,
    postal_code: state.postal_code.trim() || undefined,
    country_code: state.country_code.trim().toLowerCase() || "id",
  }
}

export function formatDraftAddressDisplay(
  address: DraftOrderAddress | null | undefined
): { recipient: string; phone: string | null; lines: string[] } | null {
  if (!address) return null
  const recipient =
    [address.first_name, address.last_name].filter(Boolean).join(" ").trim() ||
    address.company ||
    "Penerima"
  const cityLine = [address.city, address.province, address.postal_code]
    .filter(Boolean)
    .join(", ")
  const lines = [
    address.company && address.company !== recipient ? address.company : null,
    address.address_1,
    address.address_2,
    cityLine || null,
    address.country_code ? address.country_code.toUpperCase() : null,
  ].filter((v): v is string => Boolean(v && v.trim()))

  if (lines.length === 0 && !address.first_name && !address.last_name) return null
  return {
    recipient,
    phone: address.phone ?? null,
    lines,
  }
}

export interface DraftOrderAddressFieldsProps {
  prefix: string
  value: DraftAddressFormState
  disabled?: boolean
  onChange: (next: DraftAddressFormState) => void
}

const INPUT_CLASS =
  "w-full rounded-lg border px-3 py-2 text-xs focus:outline-none disabled:opacity-60"
const INPUT_STYLE = {
  backgroundColor: "var(--id-surface)",
  borderColor: "var(--id-border)",
  color: "var(--id-text)",
} as const

/**
 * Reusable structured address inputs for draft order creation and editing.
 */
export function DraftOrderAddressFields({
  prefix,
  value,
  disabled = false,
  onChange,
}: DraftOrderAddressFieldsProps) {
  const update = (field: keyof DraftAddressFormState, nextVal: string) => {
    onChange({ ...value, [field]: nextVal })
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${prefix}-first-name`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Nama Depan
        </label>
        <input
          id={`${prefix}-first-name`}
          type="text"
          value={value.first_name}
          disabled={disabled}
          onChange={(e) => update("first_name", e.target.value)}
          placeholder="Contoh: Budi"
          className={INPUT_CLASS}
          style={INPUT_STYLE}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${prefix}-last-name`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Nama Belakang
        </label>
        <input
          id={`${prefix}-last-name`}
          type="text"
          value={value.last_name}
          disabled={disabled}
          onChange={(e) => update("last_name", e.target.value)}
          placeholder="Contoh: Santoso"
          className={INPUT_CLASS}
          style={INPUT_STYLE}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${prefix}-company`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Instansi / Klinik / RS (Opsional)
        </label>
        <input
          id={`${prefix}-company`}
          type="text"
          value={value.company}
          disabled={disabled}
          onChange={(e) => update("company", e.target.value)}
          placeholder="Contoh: Klinik Medika Sehat"
          className={INPUT_CLASS}
          style={INPUT_STYLE}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${prefix}-phone`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Nomor Telepon / WA
        </label>
        <input
          id={`${prefix}-phone`}
          type="tel"
          value={value.phone}
          disabled={disabled}
          onChange={(e) => update("phone", e.target.value)}
          placeholder="Contoh: 081234567890"
          className={INPUT_CLASS}
          style={INPUT_STYLE}
        />
      </div>

      <div className="flex flex-col gap-1 sm:col-span-2">
        <label htmlFor={`${prefix}-address-1`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Alamat Lengkap
        </label>
        <input
          id={`${prefix}-address-1`}
          type="text"
          value={value.address_1}
          disabled={disabled}
          onChange={(e) => update("address_1", e.target.value)}
          placeholder="Jalan, nomor gedung/rumah, RT/RW"
          className={INPUT_CLASS}
          style={INPUT_STYLE}
        />
      </div>

      <div className="flex flex-col gap-1 sm:col-span-2">
        <label htmlFor={`${prefix}-address-2`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Detail Tambahan / Kecamatan (Opsional)
        </label>
        <input
          id={`${prefix}-address-2`}
          type="text"
          value={value.address_2}
          disabled={disabled}
          onChange={(e) => update("address_2", e.target.value)}
          placeholder="Kecamatan, lantai, atau patokan"
          className={INPUT_CLASS}
          style={INPUT_STYLE}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${prefix}-city`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Kota / Kabupaten
        </label>
        <input
          id={`${prefix}-city`}
          type="text"
          value={value.city}
          disabled={disabled}
          onChange={(e) => update("city", e.target.value)}
          placeholder="Contoh: Surabaya"
          className={INPUT_CLASS}
          style={INPUT_STYLE}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${prefix}-province`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Provinsi
        </label>
        <input
          id={`${prefix}-province`}
          type="text"
          value={value.province}
          disabled={disabled}
          onChange={(e) => update("province", e.target.value)}
          placeholder="Contoh: Jawa Timur"
          className={INPUT_CLASS}
          style={INPUT_STYLE}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${prefix}-postal`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Kode Pos
        </label>
        <input
          id={`${prefix}-postal`}
          type="text"
          value={value.postal_code}
          disabled={disabled}
          onChange={(e) => update("postal_code", e.target.value)}
          placeholder="Contoh: 60111"
          className={INPUT_CLASS}
          style={INPUT_STYLE}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${prefix}-country`} className="text-xs font-medium" style={{ color: "var(--id-heading)" }}>
          Kode Negara
        </label>
        <input
          id={`${prefix}-country`}
          type="text"
          maxLength={2}
          value={value.country_code}
          disabled={disabled}
          onChange={(e) => update("country_code", e.target.value.toLowerCase())}
          placeholder="id"
          className={`${INPUT_CLASS} uppercase font-mono`}
          style={INPUT_STYLE}
        />
      </div>
    </div>
  )
}

import { SectionCard } from "../ui"
import type {
  ShippingLabelPaperSize,
  ShippingLabelSettings,
} from "./shipping-label-format"

export interface ShippingLabelSettingsPanelProps {
  settings: ShippingLabelSettings
  onChange: (next: ShippingLabelSettings) => void
  disabled?: boolean
}

type BooleanSettingKey = keyof Omit<ShippingLabelSettings, "defaultPaperSize">

interface CheckboxRowProps {
  id: string
  label: string
  hint?: string
  checked: boolean
  disabled?: boolean
  indented?: boolean
  onToggle: (checked: boolean) => void
}

function CheckboxRow({
  id,
  label,
  hint,
  checked,
  disabled = false,
  indented = false,
  onToggle,
}: CheckboxRowProps) {
  return (
    <label
      htmlFor={id}
      className={`flex items-start gap-2.5 rounded-lg px-2 py-1.5 transition-colors ${
        indented ? "ml-5 border-l border-[var(--id-border)] pl-3" : ""
      } ${
        disabled
          ? "cursor-not-allowed opacity-50"
          : "cursor-pointer hover:bg-[var(--id-surface-muted)]"
      }`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onToggle(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--id-border)] accent-[var(--id-primary)] cursor-pointer disabled:cursor-not-allowed"
      />
      <span className="min-w-0 flex flex-col">
        <span className="text-xs font-medium text-[var(--id-heading)] leading-snug">
          {label}
        </span>
        {hint ? (
          <span className="text-[11px] text-[var(--id-text-muted)] leading-snug">
            {hint}
          </span>
        ) : null}
      </span>
    </label>
  )
}

function FieldGroup({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5 pt-3 first:pt-0 border-t border-[var(--id-border)] first:border-t-0">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--id-text-muted)]">
        {title}
      </h3>
      <div className="space-y-0.5">{children}</div>
    </div>
  )
}

/**
 * Left-hand configuration panel for "Pengaturan Label Pengiriman".
 * Controls visibility and privacy masking options for printed labels.
 */
export function ShippingLabelSettingsPanel({
  settings,
  onChange,
  disabled = false,
}: ShippingLabelSettingsPanelProps) {
  const setFlag = (key: BooleanSettingKey, value: boolean) => {
    onChange({
      ...settings,
      [key]: value,
    })
  }

  const setPaperSize = (value: ShippingLabelPaperSize) => {
    onChange({
      ...settings,
      defaultPaperSize: value,
    })
  }

  return (
    <SectionCard
      title="Isi Detail Resi"
      subtitle="Atur elemen informasi dan sensor privasi yang berlaku pada cetak satuan maupun massal."
    >
      <div className="space-y-3">
        <FieldGroup title="Asuransi">
          <CheckboxRow
            id="sl-show-insurance"
            label="Nilai Asuransi"
            checked={settings.showInsurance}
            disabled={disabled}
            onToggle={(checked) => setFlag("showInsurance", checked)}
          />
          <CheckboxRow
            id="sl-show-insurance-nominal"
            label="Nominal Asuransi"
            hint="Tampil nominal Rupiah; jika nonaktif tampil Ya / Tidak."
            checked={settings.showInsuranceNominal}
            disabled={disabled || !settings.showInsurance}
            indented
            onToggle={(checked) => setFlag("showInsuranceNominal", checked)}
          />
        </FieldGroup>

        <FieldGroup title="Ongkos Kirim">
          <CheckboxRow
            id="sl-show-shipping-fee"
            label="Ongkos Kirim"
            checked={settings.showShippingFee}
            disabled={disabled}
            onToggle={(checked) => setFlag("showShippingFee", checked)}
          />
        </FieldGroup>

        <FieldGroup title="Barang">
          <CheckboxRow
            id="sl-show-item-list"
            label="Daftar Barang"
            checked={settings.showItemList}
            disabled={disabled}
            onToggle={(checked) => setFlag("showItemList", checked)}
          />
          <CheckboxRow
            id="sl-show-item-description"
            label="Deskripsi Barang"
            checked={settings.showItemDescription}
            disabled={disabled || !settings.showItemList}
            indented
            onToggle={(checked) => setFlag("showItemDescription", checked)}
          />
          <CheckboxRow
            id="sl-show-item-sku"
            label="SKU Barang"
            checked={settings.showItemSku}
            disabled={disabled || !settings.showItemList}
            indented
            onToggle={(checked) => setFlag("showItemSku", checked)}
          />
        </FieldGroup>

        <FieldGroup title="Pengirim">
          <CheckboxRow
            id="sl-show-sender-phone"
            label="No. Telp Pengirim"
            checked={settings.showSenderPhone}
            disabled={disabled}
            onToggle={(checked) => setFlag("showSenderPhone", checked)}
          />
          <CheckboxRow
            id="sl-show-sender-address"
            label="Alamat Pengirim"
            checked={settings.showSenderAddress}
            disabled={disabled}
            onToggle={(checked) => setFlag("showSenderAddress", checked)}
          />
        </FieldGroup>

        <FieldGroup title="Penerima">
          <CheckboxRow
            id="sl-mask-recipient-phone"
            label="Sensor No. Telp Penerima"
            hint="Contoh: 0812******90"
            checked={settings.maskRecipientPhone}
            disabled={disabled}
            onToggle={(checked) => setFlag("maskRecipientPhone", checked)}
          />
          <CheckboxRow
            id="sl-mask-recipient-name"
            label="Sensor Nama Penerima"
            hint="Contoh: D****** H****** W******"
            checked={settings.maskRecipientName}
            disabled={disabled}
            onToggle={(checked) => setFlag("maskRecipientName", checked)}
          />
        </FieldGroup>

        <div className="space-y-2 pt-3 border-t border-[var(--id-border)]">
          <label
            htmlFor="sl-default-paper-size"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--id-text-muted)]"
          >
            Tipe Label
          </label>
          <select
            id="sl-default-paper-size"
            value={settings.defaultPaperSize}
            disabled={disabled}
            onChange={(e) => setPaperSize(e.target.value as ShippingLabelPaperSize)}
            className="w-full rounded-lg border border-[var(--id-border)] bg-[var(--id-surface)] px-3 py-2 text-xs font-medium text-[var(--id-heading)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="thermal">Thermal 100×150 mm (A6)</option>
            <option value="a4">Kertas A4</option>
          </select>
          <p className="text-[11px] text-[var(--id-text-muted)]">
            Digunakan sebagai ukuran kertas awal saat membuka modal cetak resi atau cetak massal.
          </p>
        </div>
      </div>
    </SectionCard>
  )
}

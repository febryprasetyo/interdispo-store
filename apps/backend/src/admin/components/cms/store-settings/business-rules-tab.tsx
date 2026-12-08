import type { StoreBusinessRulesConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatRupiah } from "../../../lib/format"
import { SectionCard } from "../../ui"
import { CmsTextField } from "../shared"
import { LoyaltyProgramCard } from "./loyalty-program-card"

interface Props {
  value: StoreBusinessRulesConfig
  disabled: boolean
  onChange: (updater: (cur: StoreBusinessRulesConfig) => StoreBusinessRulesConfig) => void
}

function toNonNegInt(raw: string, min = 0): number {
  const parsed = Math.floor(Number(raw))
  if (!Number.isFinite(parsed)) return min
  return Math.max(min, parsed)
}

export function BusinessRulesTab({ value, disabled, onChange }: Props) {
  const set = (patch: Partial<StoreBusinessRulesConfig>) => onChange((cur) => ({ ...cur, ...patch }))

  return (
    <div className="flex flex-col gap-5">
      <SectionCard
        number={1}
        title="Gratis Ongkir & Asuransi Pengiriman"
        subtitle="Nilai di bawah ini langsung dipakai di keranjang belanja, halaman checkout, dan perhitungan ongkir."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CmsTextField
            label="Minimum Belanja Gratis Ongkir (Rp)"
            type="number"
            value={String(value.freeShippingThreshold)}
            disabled={disabled}
            hint={`Saat ini: ${formatRupiah(value.freeShippingThreshold)} (isi 0 untuk menonaktifkan)`}
            onChange={(v) => set({ freeShippingThreshold: toNonNegInt(v, 0) })}
          />
          <CmsTextField
            label="Biaya Asuransi Pengiriman (Rp)"
            type="number"
            value={String(value.shippingInsuranceFee)}
            disabled={disabled}
            hint={`Saat ini: ${formatRupiah(value.shippingInsuranceFee)} per pesanan`}
            onChange={(v) => set({ shippingInsuranceFee: toNonNegInt(v, 0) })}
          />
        </div>
      </SectionCard>

      <SectionCard
        number={2}
        title="Ambang Batas Stok & Klaim Retur"
        subtitle="Mengatur peringatan stok menipis di halaman produk dan Dashboard, serta batas waktu pengajuan klaim retur."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CmsTextField
            label="Ambang Batas Stok Menipis (Unit)"
            type="number"
            value={String(value.lowStockThreshold)}
            disabled={disabled}
            hint={`Produk dengan stok di bawah ${value.lowStockThreshold} unit ditandai stok menipis.`}
            onChange={(v) => set({ lowStockThreshold: toNonNegInt(v, 1) })}
          />
          <CmsTextField
            label="Batas Waktu Klaim Retur (Jam)"
            type="number"
            value={String(value.returnClaimWindowHours)}
            disabled={disabled}
            hint={`Pembeli dapat mengajukan komplain maksimal ${value.returnClaimWindowHours} jam setelah pesanan terkirim.`}
            onChange={(v) => set({ returnClaimWindowHours: toNonNegInt(v, 1) })}
          />
        </div>
      </SectionCard>

      <LoyaltyProgramCard
        value={value.loyalty}
        disabled={disabled}
        onChange={(loyalty) => set({ loyalty })}
      />
    </div>
  )
}

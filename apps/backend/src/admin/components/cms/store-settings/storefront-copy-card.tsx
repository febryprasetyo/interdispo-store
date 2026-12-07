import type { StorePoliciesConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard } from "../../ui"
import { CmsTextField } from "../shared"

type CopyKey = "cartFreeShippingUnlockedText" | "cartEmptyDescription" | "pdpGuaranteeSummary" | "shippingInsuranceTitle" | "shippingInsuranceDescription" | "instantCourierPinpointHint" | "orderPaidStatusNote" | "loyaltyPointsLabel"

const COPY_FIELDS: { key: CopyKey; label: string; maxLength: number; multiline: boolean }[] = [
  { key: "cartFreeShippingUnlockedText", label: "Keranjang: teks saat gratis ongkir tercapai", maxLength: 200, multiline: false },
  { key: "cartEmptyDescription", label: "Keranjang: deskripsi saat keranjang kosong", maxLength: 300, multiline: true },
  { key: "pdpGuaranteeSummary", label: "Halaman produk: ringkasan jaminan", maxLength: 240, multiline: true },
  { key: "shippingInsuranceTitle", label: "Checkout: judul asuransi pengiriman", maxLength: 120, multiline: false },
  { key: "shippingInsuranceDescription", label: "Checkout: deskripsi asuransi pengiriman", maxLength: 300, multiline: true },
  { key: "instantCourierPinpointHint", label: "Checkout: petunjuk pinpoint kurir instan", maxLength: 300, multiline: true },
  { key: "orderPaidStatusNote", label: "Riwayat pesanan: keterangan setelah pembayaran terverifikasi", maxLength: 160, multiline: false },
  { key: "loyaltyPointsLabel", label: "Akun: nama program poin loyalitas", maxLength: 60, multiline: false },
]

interface Props {
  value: StorePoliciesConfig
  disabled: boolean
  set: (patch: Partial<StorePoliciesConfig>) => void
}

/** Seksi 5 — teks informasi/klaim yang tampil di keranjang, halaman produk, checkout & akun. */
export function StorefrontCopyCard({ value, disabled, set }: Props) {
  return (
    <SectionCard
      number={5}
      title="Teks Informasi Storefront"
      subtitle="Klaim & keterangan toko yang tampil di keranjang, halaman produk, checkout, dan akun pelanggan."
    >
      <div className="flex flex-col gap-4">
        {COPY_FIELDS.map((field) => (
          <CmsTextField
            key={field.key}
            label={field.label}
            multiline={field.multiline}
            rows={field.multiline ? 2 : undefined}
            value={value[field.key] ?? ""}
            maxLength={field.maxLength}
            disabled={disabled}
            onChange={(v) => set({ [field.key]: v })}
          />
        ))}
      </div>
    </SectionCard>
  )
}

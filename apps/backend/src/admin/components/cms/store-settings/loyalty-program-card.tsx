import type { LoyaltySettings } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatRupiah } from "../../../lib/format"
import { SectionCard, ToggleSwitch } from "../../ui"
import { CmsTextField } from "../shared"

/** Same values as the backend DEFAULT_LOYALTY_SETTINGS, used while CMS has none stored. */
export const FALLBACK_LOYALTY_SETTINGS: LoyaltySettings = {
  pointsEnabled: true,
  earnRupiahPerPoint: 10000,
  pointValueRupiah: 100,
  minRedeemPoints: 50,
  maxRedeemPercent: 50,
  expiryMonths: 12,
}

/** Example cart used for the live calculation preview. */
const EXAMPLE_PRODUCT_AMOUNT = 500_000

interface Props {
  value: LoyaltySettings | undefined
  disabled: boolean
  onChange: (next: LoyaltySettings) => void
}

function toInt(raw: string, min: number, max: number): number {
  const parsed = Math.floor(Number(raw))
  if (!Number.isFinite(parsed)) return min
  return Math.min(max, Math.max(min, parsed))
}

/** Seksi 3 — parameter program Poin Dispo (P1–P5) dengan contoh perhitungan langsung. */
export function LoyaltyProgramCard({ value, disabled, onChange }: Props) {
  const cfg = { ...FALLBACK_LOYALTY_SETTINGS, ...(value ?? {}) }
  const set = (patch: Partial<LoyaltySettings>) => onChange({ ...cfg, ...patch })

  const earned = Math.floor(EXAMPLE_PRODUCT_AMOUNT / Math.max(1, cfg.earnRupiahPerPoint))
  const capRupiah = Math.floor((EXAMPLE_PRODUCT_AMOUNT * cfg.maxRedeemPercent) / 100)
  const capPoints = Math.floor(capRupiah / Math.max(1, cfg.pointValueRupiah))
  const returnRate = ((cfg.pointValueRupiah / Math.max(1, cfg.earnRupiahPerPoint)) * 100).toFixed(1)

  return (
    <SectionCard
      number={3}
      title="Program Poin Dispo"
      subtitle="Aturan perolehan dan pemakaian poin pelanggan. Perubahan berlaku untuk pesanan baru; poin yang sudah tercatat tidak dihitung ulang."
    >
      <div className="flex flex-col gap-4">
        <ToggleSwitch
          checked={cfg.pointsEnabled}
          disabled={disabled}
          label="Aktifkan Program Poin"
          description="Jika nonaktif, pesanan baru tidak mendapat poin dan poin tidak dapat dipakai di checkout. Saldo yang ada tetap tersimpan."
          onChange={(next) => set({ pointsEnabled: next })}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CmsTextField
            label="Belanja per 1 Poin (Rp)"
            type="number"
            value={String(cfg.earnRupiahPerPoint)}
            disabled={disabled}
            hint={`Setiap ${formatRupiah(cfg.earnRupiahPerPoint)} belanja produk (setelah promo) = 1 poin.`}
            onChange={(v) => set({ earnRupiahPerPoint: toInt(v, 100, 10_000_000) })}
          />
          <CmsTextField
            label="Nilai 1 Poin (Rp)"
            type="number"
            value={String(cfg.pointValueRupiah)}
            disabled={disabled}
            hint={`1 poin = potongan ${formatRupiah(cfg.pointValueRupiah)} saat checkout.`}
            onChange={(v) => set({ pointValueRupiah: toInt(v, 1, 1_000_000) })}
          />
          <CmsTextField
            label="Minimal Pemakaian (Poin)"
            type="number"
            value={String(cfg.minRedeemPoints)}
            disabled={disabled}
            hint="Poin baru bisa dipakai bila saldo aktif mencapai angka ini."
            onChange={(v) => set({ minRedeemPoints: toInt(v, 1, 1_000_000) })}
          />
          <CmsTextField
            label="Maksimal Potongan (% Subtotal Produk)"
            type="number"
            value={String(cfg.maxRedeemPercent)}
            disabled={disabled}
            hint="Dihitung dari subtotal produk setelah promo; ongkir tidak bisa dibayar poin."
            onChange={(v) => set({ maxRedeemPercent: toInt(v, 1, 100) })}
          />
          <CmsTextField
            label="Masa Berlaku Poin (Bulan)"
            type="number"
            value={String(cfg.expiryMonths)}
            disabled={disabled}
            hint={cfg.expiryMonths > 0 ? `Poin hangus ${cfg.expiryMonths} bulan setelah aktif.` : "0 = poin tidak pernah hangus."}
            onChange={(v) => set({ expiryMonths: toInt(v, 0, 120) })}
          />
        </div>
        <div
          className="rounded-lg border px-3.5 py-3 text-xs leading-relaxed"
          style={{ backgroundColor: "var(--id-surface-subtle)", borderColor: "var(--id-border)", color: "var(--id-text)" }}
        >
          <div className="font-semibold mb-1" style={{ color: "var(--id-heading)" }}>
            Contoh: belanja produk {formatRupiah(EXAMPLE_PRODUCT_AMOUNT)}
          </div>
          <div>Poin didapat: {earned.toLocaleString("id-ID")} poin (senilai {formatRupiah(earned * cfg.pointValueRupiah)}, imbal balik {returnRate}%).</div>
          <div>
            Potongan maksimal di checkout: {formatRupiah(capPoints * cfg.pointValueRupiah)} ({capPoints.toLocaleString("id-ID")} poin), minimal pemakaian {cfg.minRedeemPoints.toLocaleString("id-ID")} poin.
          </div>
        </div>
      </div>
    </SectionCard>
  )
}

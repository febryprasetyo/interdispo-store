import type { StorePoliciesConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard } from "../../ui"
import { CmsAddButton, CmsTextField, cmsInputClass, cmsInputStyle } from "../shared"

interface Props {
  value: StorePoliciesConfig
  disabled: boolean
  set: (patch: Partial<StorePoliciesConfig>) => void
}

/** Seksi 4 — SLA tinjauan & pilihan alasan pada formulir Klaim Retur storefront. */
export function ReturnClaimPolicyCard({ value, disabled, set }: Props) {
  const reasons = value.returnReasons ?? []

  return (
    <SectionCard
      number={4}
      title="Klaim Retur"
      subtitle="Dipakai di formulir Ajukan Klaim Retur pada halaman Lacak Pesanan."
    >
      <div className="flex flex-col gap-4">
        <CmsTextField
          label="Waktu Tinjauan Klaim (SLA)"
          value={value.returnReviewSla ?? ""}
          maxLength={80}
          disabled={disabled}
          placeholder="1x24 jam kerja"
          hint="Tampil sebagai: Tim QA & Layanan Pelanggan akan meninjau video unboxing Anda dalam [SLA]."
          onChange={(v) => set({ returnReviewSla: v })}
        />

        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold" style={{ color: "var(--id-text)" }}>
            Pilihan Alasan Retur ({reasons.length} pilihan)
          </span>
          {reasons.map((reason, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-6 text-center text-xs font-bold" style={{ color: "var(--id-text-muted)" }}>
                {idx + 1}.
              </span>
              <input
                value={reason}
                disabled={disabled}
                maxLength={160}
                onChange={(e) =>
                  set({ returnReasons: reasons.map((r, i) => (i === idx ? e.target.value : r)) })
                }
                className={cmsInputClass}
                style={cmsInputStyle}
              />
              <button
                type="button"
                disabled={disabled || reasons.length <= 1}
                onClick={() => set({ returnReasons: reasons.filter((_, i) => i !== idx) })}
                className="px-2 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                style={{ ...cmsInputStyle, color: "#ef4444" }}
              >
                Hapus
              </button>
            </div>
          ))}
          <CmsAddButton
            label="Tambah Alasan Retur"
            disabled={disabled || reasons.length >= 12}
            onClick={() => set({ returnReasons: [...reasons, ""] })}
          />
        </div>
      </div>
    </SectionCard>
  )
}

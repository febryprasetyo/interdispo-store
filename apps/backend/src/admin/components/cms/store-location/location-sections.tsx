import type { StoreLocationConfig } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { AdminFeedbackBanner, SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsAddButton,
  CmsIconPicker,
  CmsItemCard,
  CmsItemToolbar,
  CmsTextField,
  generateCmsId,
  moveItem,
  resequence,
} from "../shared"

type Update = (updater: (cur: StoreLocationConfig) => StoreLocationConfig) => void

interface SectionProps {
  value: StoreLocationConfig
  disabled: boolean
  onChange: Update
}

export function LocationHeaderSection({ value, disabled, onChange }: SectionProps) {
  const set = (patch: Partial<StoreLocationConfig["header"]>) => onChange((c) => ({ ...c, header: { ...c.header, ...patch } }))
  return (
    <SectionCard number={1} title="Header Halaman" subtitle="Bagian pembuka halaman /lokasi-toko.">
      <div className="flex flex-col gap-3">
        <CmsTextField label="Badge" value={value.header.badge} maxLength={80} disabled={disabled} onChange={(v) => set({ badge: v })} />
        <CmsTextField label="Judul (H1)" value={value.header.title} maxLength={120} disabled={disabled} onChange={(v) => set({ title: v })} />
        <CmsTextField label="Deskripsi" multiline value={value.header.description} maxLength={400} disabled={disabled} onChange={(v) => set({ description: v })} />
      </div>
    </SectionCard>
  )
}

export function WarehouseCardSection({ value, disabled, onChange }: SectionProps) {
  const w = value.warehouseCard
  const set = (patch: Partial<StoreLocationConfig["warehouseCard"]>) => onChange((c) => ({ ...c, warehouseCard: { ...c.warehouseCard, ...patch } }))
  const patchRule = (index: number, patch: Partial<StoreLocationConfig["warehouseCard"]["sameDayRules"][number]>) =>
    set({ sameDayRules: w.sameDayRules.map((r, i) => (i === index ? { ...r, ...patch } : r)) })

  return (
    <SectionCard number="2A" title="Gudang Pusat" subtitle="Kartu alamat gudang, jadwal same-day, dan tombol navigasi.">
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsTextField label="Judul Kartu" value={w.title} maxLength={100} disabled={disabled} onChange={(v) => set({ title: v })} />
          <CmsTextField label="Subjudul" value={w.subtitle} maxLength={100} disabled={disabled} onChange={(v) => set({ subtitle: v })} />
          <CmsTextField label="Nama Lokasi" value={w.locationName} maxLength={100} disabled={disabled} onChange={(v) => set({ locationName: v })} />
          <CmsTextField label="Judul Jadwal Same-Day" value={w.sameDayHeading} maxLength={100} disabled={disabled} onChange={(v) => set({ sameDayHeading: v })} />
        </div>
        <CmsTextField label="Alamat Lengkap" multiline value={w.address} maxLength={400} disabled={disabled} onChange={(v) => set({ address: v })} />
        {w.sameDayRules.map((rule, index) => (
          <CmsItemCard key={rule.id} title={`Aturan ${index + 1}: ${rule.courierLabel}`}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => set({ sameDayRules: w.sameDayRules.filter((_, i) => i !== index) })}
              className="self-start text-[11px] font-semibold cursor-pointer disabled:opacity-40"
              style={{ color: "#ef4444" }}
            >
              Hapus aturan
            </button>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <CmsTextField label="Kurir" value={rule.courierLabel} maxLength={80} disabled={disabled} onChange={(v) => patchRule(index, { courierLabel: v })} />
              <CmsTextField label="Jam Batas (cut-off)" value={rule.cutoffTime} maxLength={30} disabled={disabled} onChange={(v) => patchRule(index, { cutoffTime: v })} />
              <CmsTextField label="Teks Sebelum Jam" value={rule.prefixText} maxLength={80} disabled={disabled} onChange={(v) => patchRule(index, { prefixText: v })} />
              <CmsTextField label="Teks Sesudah Jam" value={rule.suffixText} maxLength={80} disabled={disabled} onChange={(v) => patchRule(index, { suffixText: v })} />
            </div>
          </CmsItemCard>
        ))}
        <CmsAddButton
          label="Tambah Aturan Same-Day"
          disabled={disabled || w.sameDayRules.length >= 6}
          onClick={() =>
            set({
              sameDayRules: [
                ...w.sameDayRules,
                { id: generateCmsId("rule"), courierLabel: "Kurir Baru:", prefixText: "Pembayaran diterima sebelum", cutoffTime: "16:00 WIB", suffixText: "dikirim di hari yang sama." },
              ],
            })
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsTextField label="Label Tombol Utama" value={w.primaryCta.label} maxLength={60} disabled={disabled} onChange={(v) => set({ primaryCta: { ...w.primaryCta, label: v } })} />
          <CmsTextField label="Tautan Tombol Utama" href mono value={w.primaryCta.href} disabled={disabled} onChange={(v) => set({ primaryCta: { ...w.primaryCta, href: v } })} />
          <CmsTextField label="Label Tombol Kedua" value={w.secondaryCta.label} maxLength={60} disabled={disabled} onChange={(v) => set({ secondaryCta: { ...w.secondaryCta, label: v } })} />
          <CmsTextField label="Tautan Tombol Kedua" href mono value={w.secondaryCta.href} disabled={disabled} onChange={(v) => set({ secondaryCta: { ...w.secondaryCta, href: v } })} />
        </div>
      </div>
    </SectionCard>
  )
}

export function CsHoursSection({ value, disabled, onChange }: SectionProps) {
  const cs = value.csCard
  const set = (patch: Partial<StoreLocationConfig["csCard"]>) => onChange((c) => ({ ...c, csCard: { ...c.csCard, ...patch } }))
  const patchRow = (index: number, patch: Partial<StoreLocationConfig["csCard"]["schedules"][number]>) =>
    set({ schedules: cs.schedules.map((r, i) => (i === index ? { ...r, ...patch } : r)) })

  return (
    <SectionCard number="2B" title="Layanan Pelanggan & Jam Operasional" subtitle="Kontak CS di sini dipakai di seluruh storefront.">
      <div className="flex flex-col gap-3">
        <AdminFeedbackBanner
          type="info"
          message="Nomor WhatsApp, pesan pembuka, dan ringkasan jam operasional di sini otomatis dipakai juga oleh Footer, tombol WhatsApp melayang, dan menu Hubungi Kami di header."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsTextField label="Judul Kartu" value={cs.title} maxLength={100} disabled={disabled} onChange={(v) => set({ title: v })} />
          <CmsTextField label="Subjudul" value={cs.subtitle} maxLength={160} disabled={disabled} onChange={(v) => set({ subtitle: v })} />
        </div>
        {cs.schedules.map((row, index) => (
          <div key={row.id} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto_auto] gap-2 items-end">
            <CmsTextField label="Hari" value={row.dayLabel} maxLength={40} disabled={disabled} onChange={(v) => patchRow(index, { dayLabel: v })} />
            <CmsTextField label="Jam" value={row.hoursLabel} maxLength={40} disabled={disabled} onChange={(v) => patchRow(index, { hoursLabel: v })} />
            <ToggleSwitch label="Tutup" checked={row.isClosed} disabled={disabled} onChange={(v) => patchRow(index, { isClosed: v, hoursLabel: v ? "Tutup" : row.hoursLabel })} />
            <button
              type="button"
              disabled={disabled}
              onClick={() => set({ schedules: cs.schedules.filter((_, i) => i !== index) })}
              className="pb-2 text-[11px] font-semibold cursor-pointer disabled:opacity-40"
              style={{ color: "#ef4444" }}
            >
              Hapus
            </button>
          </div>
        ))}
        <CmsAddButton
          label="Tambah Baris Jadwal"
          disabled={disabled || cs.schedules.length >= 7}
          onClick={() => set({ schedules: [...cs.schedules, { id: generateCmsId("sch"), dayLabel: "Hari", hoursLabel: "08:00 – 17:00 WIB", isClosed: false }] })}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsTextField label="Nomor WhatsApp (tampilan)" value={cs.whatsappDisplay} maxLength={30} disabled={disabled} onChange={(v) => set({ whatsappDisplay: v })} />
          <CmsTextField
            label="Nomor WhatsApp (tautan wa.me)"
            mono
            value={cs.whatsappNumber}
            disabled={disabled}
            hint="Otomatis diubah ke format 62... saat disimpan."
            onChange={(v) => set({ whatsappNumber: v.replace(/[^\d+]/g, "") })}
          />
          <CmsTextField label="Email CS" type="email" value={cs.email} maxLength={120} disabled={disabled} onChange={(v) => set({ email: v })} />
          <CmsTextField label="Label Tombol WhatsApp" value={cs.ctaLabel} maxLength={60} disabled={disabled} onChange={(v) => set({ ctaLabel: v })} />
        </div>
        <CmsTextField label="Pesan Pembuka WhatsApp" multiline rows={2} value={cs.whatsappPrefillMessage} maxLength={300} disabled={disabled} onChange={(v) => set({ whatsappPrefillMessage: v })} />
        <CmsTextField
          label="Ringkasan Jam (Footer)"
          value={cs.compactHoursSummary}
          maxLength={120}
          disabled={disabled}
          hint="Versi singkat yang tampil di Footer dan header."
          onChange={(v) => set({ compactHoursSummary: v })}
        />
      </div>
    </SectionCard>
  )
}

export function TrustGuaranteesSection({ value, disabled, onChange }: SectionProps) {
  const g = value.guaranteesSection
  const set = (patch: Partial<StoreLocationConfig["guaranteesSection"]>) =>
    onChange((c) => ({ ...c, guaranteesSection: { ...c.guaranteesSection, ...patch } }))
  const patchItem = (index: number, patch: Partial<StoreLocationConfig["guaranteesSection"]["items"][number]>) =>
    set({ items: g.items.map((it, i) => (i === index ? { ...it, ...patch } : it)) })

  return (
    <SectionCard number={3} title="Jaminan Keaslian Produk" subtitle="Grid kartu jaminan mutu produk di bagian bawah halaman.">
      <div className="flex flex-col gap-3">
        <CmsTextField label="Judul Bagian" value={g.heading} maxLength={100} disabled={disabled} onChange={(v) => set({ heading: v })} />
        <CmsTextField label="Subjudul" value={g.subheading} maxLength={200} disabled={disabled} onChange={(v) => set({ subheading: v })} />
        {g.items.map((item, index) => (
          <CmsItemCard key={item.id} title={`Pilar ${index + 1}: ${item.title}`}>
            <CmsItemToolbar
              index={index}
              total={g.items.length}
              disabled={disabled}
              onMove={(from, to) => set({ items: moveItem(g.items, from, to) })}
              onRemove={() => set({ items: resequence(g.items.filter((_, i) => i !== index)) })}
            />
            <CmsTextField label="Judul" value={item.title} maxLength={80} disabled={disabled} onChange={(v) => patchItem(index, { title: v })} />
            <CmsTextField label="Deskripsi" multiline rows={2} value={item.description} maxLength={240} disabled={disabled} onChange={(v) => patchItem(index, { description: v })} />
            <CmsIconPicker value={item.iconName} disabled={disabled} onChange={(v) => patchItem(index, { iconName: v })} />
          </CmsItemCard>
        ))}
        <CmsAddButton
          label="Tambah Pilar"
          disabled={disabled || g.items.length >= 8}
          onClick={() =>
            set({
              items: [...g.items, { id: generateCmsId("tg"), title: "Jaminan Baru", description: "Jelaskan jaminan mutu secara singkat.", iconName: "ShieldCheck", sortOrder: g.items.length + 1 }],
            })
          }
        />
      </div>
    </SectionCard>
  )
}

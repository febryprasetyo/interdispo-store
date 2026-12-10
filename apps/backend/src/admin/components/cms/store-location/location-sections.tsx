import type {
  StoreCsScheduleRow,
  StoreLocationConfig,
  StoreTrustGuaranteeItem,
  WarehouseSameDayRule,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { AdminFeedbackBanner, SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsIcon,
  CmsIconPicker,
  CmsListEditor,
  CmsTextField,
  generateCmsId,
  itemIndexesWithIssues,
  moveItem,
  resequence,
} from "../shared"
import type { CmsIssue } from "../shared"
import { guaranteeSummary, sameDayRuleSummary, scheduleSummary } from "./store-location-summary"

type Update = (updater: (cur: StoreLocationConfig) => StoreLocationConfig) => void

interface SectionProps {
  value: StoreLocationConfig
  disabled: boolean
  onChange: Update
}

interface IssueSectionProps extends SectionProps {
  issues: CmsIssue[]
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

export function WarehouseCardSection({ value, disabled, issues, onChange }: IssueSectionProps) {
  const w = value.warehouseCard
  const set = (patch: Partial<StoreLocationConfig["warehouseCard"]>) => onChange((c) => ({ ...c, warehouseCard: { ...c.warehouseCard, ...patch } }))
  const patchRule = (index: number, patch: Partial<StoreLocationConfig["warehouseCard"]["sameDayRules"][number]>) =>
    set({ sameDayRules: w.sameDayRules.map((r, i) => (i === index ? { ...r, ...patch } : r)) })

  return (
    <SectionCard number={2} title="Gudang Pusat" subtitle="Kartu alamat gudang, jadwal same-day, dan tombol navigasi.">
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsTextField label="Judul Kartu" value={w.title} maxLength={100} disabled={disabled} onChange={(v) => set({ title: v })} />
          <CmsTextField label="Subjudul" value={w.subtitle} maxLength={100} disabled={disabled} onChange={(v) => set({ subtitle: v })} />
          <CmsTextField label="Nama Lokasi" value={w.locationName} maxLength={100} disabled={disabled} onChange={(v) => set({ locationName: v })} />
          <CmsTextField label="Judul Jadwal Same-Day" value={w.sameDayHeading} maxLength={100} disabled={disabled} onChange={(v) => set({ sameDayHeading: v })} />
        </div>
        <CmsTextField label="Alamat Lengkap" multiline value={w.address} maxLength={400} disabled={disabled} onChange={(v) => set({ address: v })} />
        <CmsListEditor<WarehouseSameDayRule>
          title="Aturan Same-Day"
          items={w.sameDayRules}
          getKey={(rule) => rule.id}
          disabled={disabled}
          maxItems={6}
          addLabel="Tambah Aturan Same-Day"
          errorIndexes={itemIndexesWithIssues(issues, "warehouseCard.sameDayRules")}
          summarize={(rule) => sameDayRuleSummary(rule)}
          onRemove={(index) => set({ sameDayRules: w.sameDayRules.filter((_, i) => i !== index) })}
          onAdd={() => {
            const created: WarehouseSameDayRule = { id: generateCmsId("rule"), courierLabel: "Kurir Baru:", prefixText: "Pembayaran diterima sebelum", cutoffTime: "16:00 WIB", suffixText: "dikirim di hari yang sama." }
            set({ sameDayRules: [...w.sameDayRules, created] })
            return created
          }}
          renderEditor={(rule, index) => (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <CmsTextField label="Kurir" value={rule.courierLabel} maxLength={80} disabled={disabled} onChange={(v) => patchRule(index, { courierLabel: v })} />
              <CmsTextField label="Jam Batas (cut-off)" value={rule.cutoffTime} maxLength={30} disabled={disabled} onChange={(v) => patchRule(index, { cutoffTime: v })} />
              <CmsTextField label="Teks Sebelum Jam" value={rule.prefixText} maxLength={80} disabled={disabled} onChange={(v) => patchRule(index, { prefixText: v })} />
              <CmsTextField label="Teks Sesudah Jam" value={rule.suffixText} maxLength={80} disabled={disabled} onChange={(v) => patchRule(index, { suffixText: v })} />
            </div>
          )}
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

export function CsHoursSection({ value, disabled, issues, onChange }: IssueSectionProps) {
  const cs = value.csCard
  const set = (patch: Partial<StoreLocationConfig["csCard"]>) => onChange((c) => ({ ...c, csCard: { ...c.csCard, ...patch } }))
  const patchRow = (index: number, patch: Partial<StoreLocationConfig["csCard"]["schedules"][number]>) =>
    set({ schedules: cs.schedules.map((r, i) => (i === index ? { ...r, ...patch } : r)) })

  return (
    <SectionCard number={3} title="Layanan Pelanggan & Jam Operasional" subtitle="Kontak CS di sini dipakai di seluruh storefront.">
      <div className="flex flex-col gap-3">
        <AdminFeedbackBanner
          type="info"
          message="Nomor WhatsApp, pesan pembuka, dan ringkasan jam operasional di sini otomatis dipakai juga oleh Footer, tombol WhatsApp melayang, dan menu Hubungi Kami di header."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <CmsTextField label="Judul Kartu" value={cs.title} maxLength={100} disabled={disabled} onChange={(v) => set({ title: v })} />
          <CmsTextField label="Subjudul" value={cs.subtitle} maxLength={160} disabled={disabled} onChange={(v) => set({ subtitle: v })} />
        </div>
        <CmsListEditor<StoreCsScheduleRow>
          title="Jadwal Operasional"
          items={cs.schedules}
          getKey={(row) => row.id}
          disabled={disabled}
          maxItems={7}
          addLabel="Tambah Baris Jadwal"
          errorIndexes={itemIndexesWithIssues(issues, "csCard.schedules")}
          summarize={(row) => scheduleSummary(row)}
          onRemove={(index) => set({ schedules: cs.schedules.filter((_, i) => i !== index) })}
          onAdd={() => {
            const created: StoreCsScheduleRow = { id: generateCmsId("sch"), dayLabel: "Hari", hoursLabel: "08:00 – 17:00 WIB", isClosed: false }
            set({ schedules: [...cs.schedules, created] })
            return created
          }}
          renderEditor={(row, index) => (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2 items-end">
              <CmsTextField label="Hari" value={row.dayLabel} maxLength={40} disabled={disabled} onChange={(v) => patchRow(index, { dayLabel: v })} />
              <CmsTextField label="Jam" value={row.hoursLabel} maxLength={40} disabled={disabled} onChange={(v) => patchRow(index, { hoursLabel: v })} />
              <ToggleSwitch label="Tutup" checked={row.isClosed} disabled={disabled} onChange={(v) => patchRow(index, { isClosed: v, hoursLabel: v ? "Tutup" : row.hoursLabel })} />
            </div>
          )}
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

export function TrustGuaranteesSection({ value, disabled, issues, onChange }: IssueSectionProps) {
  const g = value.guaranteesSection
  const set = (patch: Partial<StoreLocationConfig["guaranteesSection"]>) =>
    onChange((c) => ({ ...c, guaranteesSection: { ...c.guaranteesSection, ...patch } }))
  const patchItem = (index: number, patch: Partial<StoreLocationConfig["guaranteesSection"]["items"][number]>) =>
    set({ items: g.items.map((it, i) => (i === index ? { ...it, ...patch } : it)) })

  return (
    <SectionCard number={4} title="Jaminan Keaslian Produk" subtitle="Grid kartu jaminan mutu produk di bagian bawah halaman.">
      <div className="flex flex-col gap-3">
        <CmsTextField label="Judul Bagian" value={g.heading} maxLength={100} disabled={disabled} onChange={(v) => set({ heading: v })} />
        <CmsTextField label="Subjudul" value={g.subheading} maxLength={200} disabled={disabled} onChange={(v) => set({ subheading: v })} />
        <CmsListEditor<StoreTrustGuaranteeItem>
          title="Kartu Jaminan"
          items={g.items}
          getKey={(item) => item.id}
          disabled={disabled}
          maxItems={8}
          addLabel="Tambah Pilar"
          errorIndexes={itemIndexesWithIssues(issues, "guaranteesSection.items")}
          summarize={(item) => {
            const s = guaranteeSummary(item)
            return { title: s.title, subtitle: s.subtitle, leading: <CmsIcon name={s.iconName} /> }
          }}
          onMove={(from, to) => set({ items: moveItem(g.items, from, to) })}
          onRemove={(index) => set({ items: resequence(g.items.filter((_, i) => i !== index)) })}
          onAdd={() => {
            const created: StoreTrustGuaranteeItem = { id: generateCmsId("tg"), title: "Jaminan Baru", description: "Jelaskan jaminan mutu secara singkat.", iconName: "ShieldCheck", sortOrder: g.items.length + 1 }
            set({ items: [...g.items, created] })
            return created
          }}
          renderEditor={(item, index) => (
            <div className="flex flex-col gap-3">
              <CmsTextField label="Judul" value={item.title} maxLength={80} disabled={disabled} onChange={(v) => patchItem(index, { title: v })} />
              <CmsTextField label="Deskripsi" multiline rows={2} value={item.description} maxLength={240} disabled={disabled} onChange={(v) => patchItem(index, { description: v })} />
              <CmsIconPicker value={item.iconName} disabled={disabled} onChange={(v) => patchItem(index, { iconName: v })} />
            </div>
          )}
        />
      </div>
    </SectionCard>
  )
}

import type {
  StoreBadgeConfigItem,
  StoreConfigPayload,
  StoreMarketplaceConfigItem,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { navigateAdmin } from "../../../lib/admin-navigation"
import { SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsAddButton,
  CmsImageField,
  CmsItemCard,
  CmsItemToolbar,
  CmsStatusPill,
  CmsTextField,
  generateCmsId,
} from "../shared"

interface Props {
  value: StoreConfigPayload
  disabled: boolean
  onChange: (updater: (cur: StoreConfigPayload) => StoreConfigPayload) => void
}

function sortSnake<T extends { sort_order: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.sort_order - b.sort_order)
}

function moveSnake<T extends { sort_order: number }>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items
  const next = [...items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next.map((item, idx) => ({ ...item, sort_order: idx + 1 }))
}

function resequenceSnake<T extends { sort_order: number }>(items: T[]): T[] {
  return items.map((item, idx) => ({ ...item, sort_order: idx + 1 }))
}

export function FooterStripEditor({ value, disabled, onChange }: Props) {
  const shipping = sortSnake(value.shippingPartners)
  const marketplaces = sortSnake(value.marketplaces)
  const payments = sortSnake(value.paymentMethods)

  const setShipping = (next: StoreBadgeConfigItem[]) =>
    onChange((cur) => ({ ...cur, shippingPartners: next }))
  const setMarketplaces = (next: StoreMarketplaceConfigItem[]) =>
    onChange((cur) => ({ ...cur, marketplaces: next }))
  const setPayments = (next: StoreBadgeConfigItem[]) =>
    onChange((cur) => ({ ...cur, paymentMethods: next }))

  return (
    <div className="flex flex-col gap-5">
      <SectionCard
        number={3}
        title="Mitra Pengiriman (Footer & Checkout)"
        subtitle="Kurir aktif tampil di Footer sekaligus menjadi pilihan kurir saat checkout."
      >
        <div className="flex flex-col gap-3">
          {shipping.map((item, idx) => (
            <CmsItemCard
              key={item.id}
              title={`${idx + 1}. ${item.label || item.code}`}
              badge={<CmsStatusPill active={item.is_active} />}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono" style={{ color: "var(--id-text-muted)" }}>
                  Kode: {item.code || "-"}
                </span>
                <CmsItemToolbar
                  index={idx}
                  total={shipping.length}
                  disabled={disabled}
                  onMove={(from, to) => setShipping(moveSnake(shipping, from, to))}
                  onRemove={() => setShipping(resequenceSnake(shipping.filter((x) => x.id !== item.id)))}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <CmsTextField
                  label="Kode Kurir"
                  mono
                  value={item.code}
                  maxLength={32}
                  disabled={disabled}
                  placeholder="jne / sicepat / gojek"
                  onChange={(v) =>
                    setShipping(shipping.map((x) => (x.id === item.id ? { ...x, code: v.toLowerCase().trim() } : x)))
                  }
                />
                <CmsTextField
                  label="Label Tampilan"
                  value={item.label}
                  maxLength={40}
                  disabled={disabled}
                  onChange={(v) =>
                    setShipping(shipping.map((x) => (x.id === item.id ? { ...x, label: v } : x)))
                  }
                />
              </div>
              <ToggleSwitch
                label="Aktifkan Kurir di Storefront & Checkout"
                checked={item.is_active}
                disabled={disabled}
                onChange={(v) =>
                  setShipping(shipping.map((x) => (x.id === item.id ? { ...x, is_active: v } : x)))
                }
              />
            </CmsItemCard>
          ))}
          <CmsAddButton
            label="Tambah Mitra Pengiriman"
            disabled={disabled}
            onClick={() =>
              setShipping([
                ...shipping,
                {
                  id: generateCmsId("ship"),
                  code: "kurir_baru",
                  label: "Kurir Baru",
                  is_active: true,
                  sort_order: shipping.length + 1,
                },
              ])
            }
          />
        </div>
      </SectionCard>

      <SectionCard
        number={4}
        title="Toko Resmi di Marketplace"
        subtitle="Tautan dan ikon toko resmi Interdispo di marketplace eksternal."
      >
        <div className="flex flex-col gap-3">
          {marketplaces.map((item, idx) => (
            <CmsItemCard
              key={item.id}
              title={`${idx + 1}. ${item.name || item.code}`}
              badge={<CmsStatusPill active={item.is_active} />}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono" style={{ color: "var(--id-text-muted)" }}>
                  Kode: {item.code || "-"}
                </span>
                <CmsItemToolbar
                  index={idx}
                  total={marketplaces.length}
                  disabled={disabled}
                  onMove={(from, to) => setMarketplaces(moveSnake(marketplaces, from, to))}
                  onRemove={() => setMarketplaces(resequenceSnake(marketplaces.filter((x) => x.id !== item.id)))}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <CmsTextField
                  label="Kode"
                  mono
                  value={item.code}
                  maxLength={32}
                  disabled={disabled}
                  onChange={(v) =>
                    setMarketplaces(marketplaces.map((x) => (x.id === item.id ? { ...x, code: v.toLowerCase().trim() } : x)))
                  }
                />
                <CmsTextField
                  label="Nama Marketplace"
                  value={item.name}
                  maxLength={50}
                  disabled={disabled}
                  onChange={(v) =>
                    setMarketplaces(marketplaces.map((x) => (x.id === item.id ? { ...x, name: v } : x)))
                  }
                />
                <CmsTextField
                  label="URL Toko Resmi"
                  href
                  mono
                  value={item.url}
                  maxLength={240}
                  disabled={disabled}
                  onChange={(v) =>
                    setMarketplaces(marketplaces.map((x) => (x.id === item.id ? { ...x, url: v } : x)))
                  }
                />
              </div>
              <CmsImageField
                label="Ikon Marketplace"
                value={item.icon_url}
                sizeGuide="64 x 64 px (PNG/WebP)"
                aspectRatio="1 / 1"
                disabled={disabled}
                onChange={(v) =>
                  setMarketplaces(marketplaces.map((x) => (x.id === item.id ? { ...x, icon_url: v } : x)))
                }
              />
              <ToggleSwitch
                label="Tampilkan di Footer"
                checked={item.is_active}
                disabled={disabled}
                onChange={(v) =>
                  setMarketplaces(marketplaces.map((x) => (x.id === item.id ? { ...x, is_active: v } : x)))
                }
              />
            </CmsItemCard>
          ))}
          <CmsAddButton
            label="Tambah Marketplace"
            disabled={disabled}
            onClick={() =>
              setMarketplaces([
                ...marketplaces,
                {
                  id: generateCmsId("mp"),
                  code: "marketplace",
                  name: "Marketplace Baru",
                  icon_url: "/images/mp-tokopedia.png",
                  url: "https://",
                  is_active: true,
                  sort_order: marketplaces.length + 1,
                },
              ])
            }
          />
        </div>
      </SectionCard>

      <SectionCard
        number={5}
        title="Logo Metode Pembayaran di Footer"
        subtitle="Atur label & urutan logo pembayaran di Footer. Aktif/nonaktifnya metode pembayaran diatur di Pengaturan Metode Pembayaran."
        actions={
          <button
            type="button"
            onClick={() => navigateAdmin("/app/settings/payments")}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--id-tint)",
              color: "var(--id-primary)",
              border: "1px solid var(--id-badge-blue-border)",
            }}
          >
            Buka Metode Pembayaran
          </button>
        }
      >
        <div className="flex flex-wrap gap-2 pb-2">
          {payments.filter((p) => p.is_active).map((p) => (
            <span
              key={p.id}
              className="px-2.5 py-1 rounded-md text-xs font-semibold"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                border: "1px solid var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              {p.label}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-2.5">
          {payments.map((item, idx) => (
            <div
              key={item.id}
              className="p-3 rounded-lg flex flex-col sm:flex-row sm:items-center gap-3"
              style={{ border: "1px solid var(--id-border)", backgroundColor: "var(--id-surface-subtle)" }}
            >
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <CmsTextField
                  label="Kode Metode"
                  mono
                  value={item.code}
                  maxLength={32}
                  disabled={disabled}
                  onChange={(v) =>
                    setPayments(payments.map((x) => (x.id === item.id ? { ...x, code: v.toLowerCase().trim() } : x)))
                  }
                />
                <CmsTextField
                  label="Label"
                  value={item.label}
                  maxLength={40}
                  disabled={disabled}
                  onChange={(v) =>
                    setPayments(payments.map((x) => (x.id === item.id ? { ...x, label: v } : x)))
                  }
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    setPayments(payments.map((x) => (x.id === item.id ? { ...x, is_active: !x.is_active } : x)))
                  }
                  className="cursor-pointer disabled:opacity-50"
                >
                  <CmsStatusPill active={item.is_active} />
                </button>
                <CmsItemToolbar
                  index={idx}
                  total={payments.length}
                  disabled={disabled}
                  onMove={(from, to) => setPayments(moveSnake(payments, from, to))}
                />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}

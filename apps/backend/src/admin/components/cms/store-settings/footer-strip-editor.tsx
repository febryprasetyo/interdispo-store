import type {
  StoreBadgeConfigItem,
  StoreConfigPayload,
  StoreMarketplaceConfigItem,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard } from "../../ui"
import { CmsImageField, CmsListEditor, CmsRowThumb, CmsTextField, generateCmsId } from "../shared"
import { marketplaceSummary } from "./store-settings-summary"
import { PaymentMethodsPicker } from "./payment-methods-picker"
import { ShippingPartnersPicker } from "./shipping-partners-picker"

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
  const patchMarketplace = (id: string, patch: Partial<StoreMarketplaceConfigItem>) =>
    setMarketplaces(marketplaces.map((x) => (x.id === id ? { ...x, ...patch } : x)))

  return (
    <div className="flex flex-col gap-5">
      <ShippingPartnersPicker
        items={shipping}
        assetHintUrls={marketplaces.map((m) => m.icon_url)}
        disabled={disabled}
        onChange={setShipping}
      />

      <SectionCard
        number={5}
        title="Toko Resmi di Marketplace"
        subtitle="Tautan dan ikon toko resmi Interdispo di marketplace eksternal."
      >
        <CmsListEditor<StoreMarketplaceConfigItem>
          items={marketplaces}
          getKey={(item) => item.id}
          disabled={disabled}
          addLabel="Tambah Marketplace"
          emptyText="Belum ada marketplace."
          summarize={(item) => {
            const s = marketplaceSummary(item)
            return { title: s.title || item.code.trim(), subtitle: s.subtitle, active: s.active, leading: <CmsRowThumb variant="square" src={s.imageUrl} alt="" /> }
          }}
          onToggleActive={(index, next) => patchMarketplace(marketplaces[index].id, { is_active: next })}
          onMove={(from, to) => setMarketplaces(moveSnake(marketplaces, from, to))}
          onRemove={(index) => setMarketplaces(resequenceSnake(marketplaces.filter((_, i) => i !== index)))}
          onAdd={() => {
            const created: StoreMarketplaceConfigItem = {
              id: generateCmsId("mp"),
              code: "marketplace",
              name: "Marketplace Baru",
              icon_url: "",
              url: "https://",
              is_active: true,
              sort_order: marketplaces.length + 1,
            }
            setMarketplaces([...marketplaces, created])
            return created
          }}
          renderEditor={(item) => (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <CmsTextField
                  label="Kode"
                  mono
                  value={item.code}
                  maxLength={32}
                  disabled={disabled}
                  onChange={(v) => patchMarketplace(item.id, { code: v.toLowerCase().trim() })}
                />
                <CmsTextField
                  label="Nama Marketplace"
                  value={item.name}
                  maxLength={50}
                  disabled={disabled}
                  onChange={(v) => patchMarketplace(item.id, { name: v })}
                />
                <CmsTextField
                  label="URL Toko Resmi"
                  href
                  mono
                  value={item.url}
                  maxLength={240}
                  disabled={disabled}
                  onChange={(v) => patchMarketplace(item.id, { url: v })}
                />
              </div>
              <CmsImageField
                label="Ikon Marketplace"
                value={item.icon_url}
                sizeGuide="64 x 64 px (PNG/WebP)"
                aspectRatio="1 / 1"
                disabled={disabled}
                onChange={(v) => patchMarketplace(item.id, { icon_url: v })}
              />
            </div>
          )}
        />
      </SectionCard>

      <PaymentMethodsPicker
        items={payments}
        assetHintUrls={[
          ...marketplaces.map((m) => m.icon_url),
          ...shipping.map((s) => s.icon_url),
        ]}
        disabled={disabled}
        onChange={setPayments}
      />
    </div>
  )
}

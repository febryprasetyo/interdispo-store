import type { StoreNavLinkItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsAddButton,
  CmsItemCard,
  CmsItemToolbar,
  CmsStatusPill,
  CmsTextField,
  generateCmsId,
  moveItem,
  resequence,
  sortBySortOrder,
} from "../shared"

interface Props {
  number: number
  title: string
  subtitle: string
  addLabel: string
  items: StoreNavLinkItem[]
  disabled: boolean
  showBadge?: boolean
  onChange: (next: StoreNavLinkItem[]) => void
}

export function NavLinksEditor({
  number,
  title,
  subtitle,
  addLabel,
  items,
  disabled,
  showBadge = false,
  onChange,
}: Props) {
  const ordered = sortBySortOrder(items)

  const patchItem = (id: string, patch: Partial<StoreNavLinkItem>) => {
    onChange(ordered.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  const handleAdd = () => {
    const nextOrder = ordered.length + 1
    onChange([
      ...ordered,
      {
        id: generateCmsId("nav"),
        label: "Tautan Baru",
        href: "/katalog",
        isActive: true,
        sortOrder: nextOrder,
        badge: null,
        openInNewTab: false,
      },
    ])
  }

  const handleRemove = (id: string) => {
    onChange(resequence(ordered.filter((item) => item.id !== id)))
  }

  return (
    <SectionCard number={number} title={title} subtitle={subtitle}>
      <div className="flex flex-col gap-3">
        {ordered.length === 0 ? (
          <p
            className="text-xs py-6 text-center rounded-lg"
            style={{ color: "var(--id-text-muted)", border: "1px dashed var(--id-border)" }}
          >
            Belum ada tautan navigasi.
          </p>
        ) : (
          ordered.map((item, idx) => (
            <CmsItemCard
              key={item.id}
              title={`${idx + 1}. ${item.label || "Tautan Tanpa Label"}`}
              badge={<CmsStatusPill active={item.isActive} />}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono" style={{ color: "var(--id-text-muted)" }}>
                  Urutan #{item.sortOrder}
                </span>
                <CmsItemToolbar
                  index={idx}
                  total={ordered.length}
                  disabled={disabled}
                  onMove={(from, to) => onChange(moveItem(ordered, from, to))}
                  onRemove={() => handleRemove(item.id)}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <CmsTextField
                  label="Label Tautan"
                  value={item.label}
                  maxLength={60}
                  disabled={disabled}
                  onChange={(v) => patchItem(item.id, { label: v })}
                />
                <CmsTextField
                  label="Tujuan Tautan (URL)"
                  href
                  mono
                  value={item.href}
                  maxLength={240}
                  disabled={disabled}
                  placeholder="/katalog atau /info/kebijakan-retur"
                  onChange={(v) => patchItem(item.id, { href: v })}
                />
                {showBadge ? (
                  <CmsTextField
                    label="Badge Opsional"
                    value={item.badge ?? ""}
                    maxLength={24}
                    disabled={disabled}
                    placeholder="Baru / Promo"
                    onChange={(v) => patchItem(item.id, { badge: v.trim() ? v : null })}
                  />
                ) : null}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <ToggleSwitch
                  label="Tampilkan Tautan"
                  checked={item.isActive}
                  disabled={disabled}
                  onChange={(v) => patchItem(item.id, { isActive: v })}
                />
                <ToggleSwitch
                  label="Buka di Tab Baru"
                  checked={Boolean(item.openInNewTab)}
                  disabled={disabled}
                  onChange={(v) => patchItem(item.id, { openInNewTab: v })}
                />
              </div>
            </CmsItemCard>
          ))
        )}

        <CmsAddButton label={addLabel} disabled={disabled} onClick={handleAdd} />
      </div>
    </SectionCard>
  )
}

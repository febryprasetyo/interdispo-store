import type { StoreNavLinkItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { navLinkSummary } from "./store-settings-summary"
import { SectionCard, ToggleSwitch } from "../../ui"
import {
  CmsListEditor,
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

  const handleAdd = (): StoreNavLinkItem => {
    const created: StoreNavLinkItem = {
      id: generateCmsId("nav"),
      label: "Tautan Baru",
      href: "/katalog",
      isActive: true,
      sortOrder: ordered.length + 1,
      badge: null,
      openInNewTab: false,
    }
    onChange([...ordered, created])
    return created
  }

  const handleRemove = (id: string) => {
    onChange(resequence(ordered.filter((item) => item.id !== id)))
  }

  return (
    <SectionCard number={number} title={title} subtitle={subtitle}>
      <CmsListEditor<StoreNavLinkItem>
        items={ordered}
        getKey={(item) => item.id}
        disabled={disabled}
        addLabel={addLabel}
        emptyText="Belum ada tautan navigasi."
        summarize={(item) => navLinkSummary(item)}
        onToggleActive={(index, next) => patchItem(ordered[index].id, { isActive: next })}
        onMove={(from, to) => onChange(moveItem(ordered, from, to))}
        onRemove={(index) => handleRemove(ordered[index].id)}
        onAdd={handleAdd}
        renderEditor={(item) => (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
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
            <ToggleSwitch
              label="Buka di Tab Baru"
              checked={Boolean(item.openInNewTab)}
              disabled={disabled}
              onChange={(v) => patchItem(item.id, { openInNewTab: v })}
            />
          </div>
        )}
      />
    </SectionCard>
  )
}

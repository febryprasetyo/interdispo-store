import type {
  StoreBadgeConfigItem,
  StoreMarketplaceConfigItem,
  StoreNavLinkItem,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export function navLinkSummary(l: StoreNavLinkItem): { title: string; subtitle: string; active: boolean } {
  const href = l.href.trim()
  return {
    title: l.label.trim(),
    subtitle: l.openInNewTab ? `${href} · tab baru` : href,
    active: l.isActive,
  }
}

export function marketplaceSummary(m: StoreMarketplaceConfigItem): {
  title: string
  subtitle: string
  imageUrl: string
  active: boolean
} {
  return { title: m.name.trim(), subtitle: m.url.trim(), imageUrl: m.icon_url.trim(), active: m.is_active }
}

export function badgeSummary(b: StoreBadgeConfigItem): {
  title: string
  subtitle: string
  imageUrl: string
  active: boolean
} {
  return { title: b.label.trim(), subtitle: b.code, imageUrl: (b.icon_url ?? "").trim(), active: b.is_active }
}

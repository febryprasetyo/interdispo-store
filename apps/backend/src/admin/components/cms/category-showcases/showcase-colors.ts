import type { CategoryShowcaseConfigItem } from "../shared"

/** Variant defaults mirroring BANNER_STYLES in storefront CategoryShowcase.tsx. */
export const SHOWCASE_VARIANT_DEFAULTS: Record<
  CategoryShowcaseConfigItem["variant"],
  { kiker: string; title: string; buttonBg: string; buttonText: string }
> = {
  blue: { kiker: "#FFFFFF", title: "#FFFFFF", buttonBg: "#FFFFFF", buttonText: "#048987" },
  teal: { kiker: "#0F172A", title: "#014EA2", buttonBg: "#014EA2", buttonText: "#FFFFFF" },
  navy: { kiker: "#FFFFFF", title: "#FFFFFF", buttonBg: "#FFFFFF", buttonText: "#014EA2" },
}

/** Effective colors after applying optional CMS overrides on top of the variant. */
export function resolveShowcaseColors(item: CategoryShowcaseConfigItem) {
  const base = SHOWCASE_VARIANT_DEFAULTS[item.variant] ?? SHOWCASE_VARIANT_DEFAULTS.blue
  const custom = Boolean(item.buttonBgColor || item.buttonTextColor)
  return {
    kiker: item.kikerColor || base.kiker,
    title: item.titleColor || base.title,
    // Storefront applies both button colors together once either is customized.
    buttonBg: custom ? item.buttonBgColor || "#FFFFFF" : base.buttonBg,
    buttonText: custom ? item.buttonTextColor || "#014EA2" : base.buttonText,
  }
}

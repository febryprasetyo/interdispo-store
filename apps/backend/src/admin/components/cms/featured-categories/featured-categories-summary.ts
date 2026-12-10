import type { FeaturedCategoryConfigItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }

export function featuredCategorySummary(
  item: FeaturedCategoryConfigItem,
  nameBySlug: Record<string, string>,
): { title: string; subtitle: string; active: boolean } {
  return {
    title: item.labelOverride?.trim() || nameBySlug[item.categorySlug]?.trim() || item.categorySlug,
    subtitle: `/katalog/${item.categorySlug}`,
    active: item.isActive,
  }
}

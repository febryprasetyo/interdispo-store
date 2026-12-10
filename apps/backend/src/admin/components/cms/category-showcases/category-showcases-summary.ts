import type { CategoryShowcaseConfigItem } from "@interdispo/shared-types" with { "resolution-mode": "import" }

export function showcaseSummary(s: CategoryShowcaseConfigItem): {
  title: string
  subtitle: string
  imageUrl: string
  active: boolean
} {
  return {
    title: s.sectionTitle.trim() || s.bannerTitle.trim(),
    subtitle: s.selectionMode === "manual" ? `${s.productIds.length} produk dipilih` : `Otomatis dari ${s.categorySlug}`,
    imageUrl: s.bannerImage.trim(),
    active: s.isActive,
  }
}

import { useEffect, useState, type CSSProperties } from "react"
import type { CategoryShowcaseConfigItem } from "../shared"
import { type CmsLookupProduct, searchAdminProducts, usePickedProducts } from "../shared"
import { ScaledFrame } from "./scaled-frame"
import { resolveShowcaseColors } from "./showcase-colors"
import { resolveShowcaseCtaLabel } from "../../../../lib/cms/showcase-filter-url"

/** Storefront desktop content width used for the preview (sizes below mirror CategoryShowcase.tsx at lg). */
const DESIGN_WIDTH = 1280
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace"

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`

function useCategoryProducts(slug: string, enabled: boolean) {
  const [products, setProducts] = useState<CmsLookupProduct[]>([])
  useEffect(() => {
    if (!enabled || !slug) return
    let cancelled = false
    searchAdminProducts({ category: slug, limit: 4 })
      .then((list) => !cancelled && setProducts(list))
      .catch(() => !cancelled && setProducts([]))
    return () => {
      cancelled = true
    }
  }, [slug, enabled])
  return products
}

/** Mirrors ProductCard `compact` in the storefront. */
function CompactCard({ p }: { p: CmsLookupProduct }) {
  const text: CSSProperties = { margin: 0 }
  return (
    <div style={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 16, padding: 12, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 8, height: "100%", boxSizing: "border-box" }}>
      <div>
        <div style={{ height: 144, borderRadius: 12, background: "#F8FAFC", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <img src={p.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", padding: 8, boxSizing: "border-box" }} />
        </div>
        <p style={{ ...text, marginTop: 8, fontSize: 13, fontWeight: 700, color: "#0F172A", lineHeight: 1.375, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{p.title}</p>
        <p style={{ ...text, marginTop: 2, fontSize: 11.5, color: "#64748B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {p.kemasanUnit} &bull; {p.permitType}
        </p>
      </div>
      <div style={{ paddingTop: 4 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div>
            <div style={{ fontFamily: MONO, fontSize: 15, fontWeight: 800, color: "#014EA2" }}>{rupiah(p.price)}</div>
            {p.originalPrice && p.originalPrice > p.price ? (
              <div style={{ fontFamily: MONO, fontSize: 10, color: "#94A3B8", textDecoration: "line-through" }}>{rupiah(p.originalPrice)}</div>
            ) : null}
          </div>
          <span style={{ width: 36, height: 36, borderRadius: 12, background: "#E8F2FC", color: "#014EA2", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>+</span>
        </div>

      </div>
    </div>
  )
}

export function ShowcaseStorefrontPreview({ item }: { item: CategoryShowcaseConfigItem }) {
  const manual = item.selectionMode === "manual"
  const picked = usePickedProducts(manual ? item.productIds : [])
  const auto = useCategoryProducts(item.categorySlug, !manual)
  const products = (manual ? picked : auto).slice(0, 4)
  const colors = resolveShowcaseColors(item)

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-lg p-2" style={{ backgroundColor: "#F8FAFC", border: "1px solid var(--id-border)", opacity: item.isActive ? 1 : 0.5 }}>
        <ScaledFrame designWidth={DESIGN_WIDTH}>
          <section style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#0F172A" }}>{item.sectionTitle}</h2>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#014EA2" }}>Lihat Semua &rarr;</span>
            </div>
            <div style={{ display: "flex", gap: 14, alignItems: "stretch" }}>
              <div style={{ width: 404, height: 232, flexShrink: 0, position: "relative", borderRadius: 16, overflow: "hidden", border: `1px solid ${item.variant === "teal" ? "#E2E8F0" : "transparent"}` }}>
                <img src={item.bannerImage} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "right" }} />
                <div style={{ position: "relative", zIndex: 1, height: "100%", padding: 24, display: "flex", alignItems: "center", boxSizing: "border-box" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 14, maxWidth: "54%" }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.25, color: colors.kiker }}>{item.kiker}</div>
                      <div style={{ fontSize: 23, fontWeight: 800, lineHeight: 1.25, letterSpacing: "-0.025em", marginTop: 2, color: colors.title }}>{item.bannerTitle}</div>
                    </div>
                    <span style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "8px 16px", boxSizing: "border-box", borderRadius: 9999, fontSize: 11, fontWeight: 800, letterSpacing: "0.025em", background: colors.buttonBg, color: colors.buttonText, boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}>
                      {resolveShowcaseCtaLabel(item.ctaLabel).toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 12 }}>
                {products.map((p) => (
                  <CompactCard key={p.id} p={p} />
                ))}
              </div>
            </div>
          </section>
        </ScaledFrame>
      </div>
      <p className="text-[11px]" style={{ color: products.length ? "var(--id-text-muted)" : "#d97706" }}>
        {products.length === 0
          ? "Belum ada produk: etalase ini tidak akan tampil di storefront."
          : `${manual ? "Produk pilihan manual" : "4 produk terlaris otomatis dari Kategori Utama"} • ${item.isActive ? "Tayang" : "Nonaktif (tidak tampil)"}`}
      </p>
    </div>
  )
}

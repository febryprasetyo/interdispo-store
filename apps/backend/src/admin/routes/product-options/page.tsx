import {
  ArrowPath as RawArrowPath,
  ArrowUpRightOnBox as RawArrowUpRightOnBox,
  CubeSolid as RawCubeSolid,
  MagnifyingGlass as RawMagnifyingGlass,
  Tag as RawTag,
} from "@medusajs/icons"
import type { ComponentType } from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import "../../styles/interdispo-admin.css"

type IconComponent = ComponentType<{ className?: string }>

const ArrowPath = RawArrowPath as unknown as IconComponent
const ArrowUpRightOnBox = RawArrowUpRightOnBox as unknown as IconComponent
const CubeSolid = RawCubeSolid as unknown as IconComponent
const MagnifyingGlass = RawMagnifyingGlass as unknown as IconComponent
const Tag = RawTag as unknown as IconComponent

interface ProductOptionValue {
  id?: string
  value?: string
}

interface ProductOption {
  id: string
  title: string
  values?: ProductOptionValue[]
}

interface VariantPrice {
  amount?: number
  currency_code?: string
}

interface ProductVariant {
  id: string
  title?: string
  sku?: string | null
  prices?: VariantPrice[]
  options?: Array<{ value?: string; option?: { title?: string } }>
}

interface AdminProduct {
  id: string
  title: string
  handle?: string
  status?: string
  metadata?: Record<string, unknown> | null
  options?: ProductOption[]
  variants?: ProductVariant[]
}

function formatIdr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0
  return `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(safe)}`
}

function getIdrPrice(variant: ProductVariant): number | null {
  if (!variant.prices || variant.prices.length === 0) return null
  const idr = variant.prices.find((p) => p.currency_code?.toLowerCase() === "idr")
  if (idr && typeof idr.amount === "number") return idr.amount
  const first = variant.prices[0]
  return typeof first?.amount === "number" ? first.amount : null
}

function navigateTo(href: string) {
  window.history.pushState({}, "", href)
  window.dispatchEvent(new PopStateEvent("popstate"))
}

export default function ProductOptionsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all")

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(
        "/admin/products?limit=100&fields=id,title,handle,status,metadata,*options,*options.values,*variants,*variants.prices",
        { credentials: "include" }
      )
      if (!res.ok) {
        const fallbackRes = await fetch("/admin/products?limit=100", {
          credentials: "include",
        })
        if (!fallbackRes.ok) {
          throw new Error(`Gagal memuat katalog produk (${fallbackRes.status})`)
        }
        const fallbackJson = (await fallbackRes.json()) as { products?: AdminProduct[] }
        setProducts(Array.isArray(fallbackJson.products) ? fallbackJson.products : [])
      } else {
        const json = (await res.json()) as { products?: AdminProduct[] }
        setProducts(Array.isArray(json.products) ? json.products : [])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal terhubung ke Medusa Admin API.")
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadProducts()
  }, [loadProducts])

  const stats = useMemo(() => {
    let totalVariants = 0
    let missingSku = 0
    const uniqueOptionTitles = new Set<string>()
    for (const p of products) {
      const variants = p.variants || []
      totalVariants += variants.length
      for (const v of variants) {
        if (!v.sku || !v.sku.trim()) missingSku += 1
      }
      for (const opt of p.options || []) {
        if (opt.title) uniqueOptionTitles.add(opt.title.trim())
      }
    }
    return {
      totalProducts: products.length,
      totalVariants,
      uniqueOptions: uniqueOptionTitles.size,
      missingSku,
    }
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return products.filter((p) => {
      if (statusFilter !== "all" && (p.status || "").toLowerCase() !== statusFilter) {
        return false
      }
      if (!q) return true
      const nie = String(p.metadata?.nie_akd_akl || "").toLowerCase()
      const variantMatch = (p.variants || []).some(
        (v) =>
          (v.sku || "").toLowerCase().includes(q) ||
          (v.title || "").toLowerCase().includes(q)
      )
      const optionMatch = (p.options || []).some((o) =>
        o.title.toLowerCase().includes(q)
      )
      return (
        p.title.toLowerCase().includes(q) ||
        (p.handle || "").toLowerCase().includes(q) ||
        nie.includes(q) ||
        variantMatch ||
        optionMatch
      )
    })
  }, [products, searchQuery, statusFilter])

  return (
    <div className="w-full flex flex-col gap-y-5">
      {/* Header Banner */}
      <div
        className="w-full rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
        style={{
          background: "linear-gradient(135deg, #01244d 0%, #014ea2 62%, #048987 100%)",
          color: "#ffffff",
        }}
      >
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-200">
            <Tag className="w-4 h-4" />
            <span>Katalog &amp; Struktur Kemasan Produk</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Varian &amp; Opsi Produk
          </h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Ringkasan seluruh SKU, ukuran, kemasan distribusi (Box / Karton / Satuan), dan harga IDR langsung dari katalog Medusa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadProducts()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.16)",
              border: "1px solid rgba(255, 255, 255, 0.28)",
              color: "#ffffff",
            }}
          >
            <ArrowPath className="w-3.5 h-3.5" />
            Muat Ulang Data
          </button>
          <a
            href="/app/products"
            onClick={(e) => {
              e.preventDefault()
              navigateTo("/app/products")
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold"
            style={{
              backgroundColor: "#ffffff",
              color: "#01244d",
            }}
          >
            <span>Kelola Semua Produk</span>
            <ArrowUpRightOnBox className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "Total Produk Medis",
            value: loading ? "..." : String(stats.totalProducts),
            sub: "Tersinkron dari /admin/products",
          },
          {
            label: "Total Varian / SKU",
            value: loading ? "..." : String(stats.totalVariants),
            sub: "Kombinasi ukuran & kemasan aktif",
          },
          {
            label: "Tipe Opsi Unik",
            value: loading ? "..." : String(stats.uniqueOptions),
            sub: "Contoh: Ukuran, Kemasan, Volume",
          },
          {
            label: "Varian Tanpa SKU",
            value: loading ? "..." : String(stats.missingSku),
            sub: stats.missingSku > 0 ? "Perlu dilengkapi untuk audit stok" : "Seluruh SKU telah terisi lengkap",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl p-4 flex flex-col gap-1.5"
            style={{
              backgroundColor: "var(--id-surface)",
              border: "1px solid var(--id-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--id-text-muted)" }}>
                {kpi.label}
              </span>
              <span style={{ color: "var(--id-teal)" }}>
                <CubeSolid className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold" style={{ color: "var(--id-heading)" }}>
              {kpi.value}
            </div>
            <div className="text-xs" style={{ color: "var(--id-text-muted)" }}>
              {kpi.sub}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div
          className="w-full rounded-xl p-4 text-sm"
          style={{
            backgroundColor: "rgba(220, 38, 38, 0.12)",
            border: "1px solid rgba(220, 38, 38, 0.35)",
            color: "#dc2626",
          }}
        >
          {error}
        </div>
      )}

      {/* Search & Table */}
      <div
        className="w-full rounded-xl overflow-hidden"
        style={{
          backgroundColor: "var(--id-surface)",
          border: "1px solid var(--id-border)",
        }}
      >
        <div
          className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
          style={{ borderBottom: "1px solid var(--id-border)" }}
        >
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "all", label: "Semua Status" },
                { id: "published", label: "Published" },
                { id: "draft", label: "Draft" },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: active ? "var(--id-primary)" : "var(--id-surface-subtle)",
                    color: active ? "#ffffff" : "var(--id-text)",
                    border: `1px solid ${active ? "var(--id-primary)" : "var(--id-border)"}`,
                  }}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
            }}
          >
            <MagnifyingGlass className="w-3.5 h-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk, SKU, NIE AKD/AKL..."
              className="bg-transparent text-xs outline-none w-56"
              style={{ color: "var(--id-text)" }}
            />
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--id-border)" }}>
                <th className="py-3 px-4">Produk Medis &amp; NIE</th>
                <th className="py-3 px-4">Opsi Kemasan / Ukuran</th>
                <th className="py-3 px-4">Varian &amp; SKU</th>
                <th className="py-3 px-4">Rentang Harga (IDR)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Detail</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm" style={{ color: "var(--id-text-muted)" }}>
                    Memuat data varian &amp; opsi produk dari Medusa...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm" style={{ color: "var(--id-text-muted)" }}>
                    Tidak ada produk yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const variants = product.variants || []
                  const options = product.options || []
                  const prices = variants
                    .map((v) => getIdrPrice(v))
                    .filter((p): p is number => p !== null)
                  const minPrice = prices.length > 0 ? Math.min(...prices) : null
                  const maxPrice = prices.length > 0 ? Math.max(...prices) : null
                  const nie = typeof product.metadata?.nie_akd_akl === "string" ? product.metadata.nie_akd_akl : null
                  const kemasan = typeof product.metadata?.kemasan_unit === "string" ? product.metadata.kemasan_unit : null
                  const isPublished = (product.status || "").toLowerCase() === "published"

                  return (
                    <tr key={product.id} style={{ borderBottom: "1px solid var(--id-border)" }}>
                      <td className="py-3.5 px-4 align-top">
                        <div className="text-sm font-semibold" style={{ color: "var(--id-heading)" }}>
                          {product.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          {nie && (
                            <span
                              className="font-mono text-[11px] px-2 py-0.5 rounded"
                              style={{
                                backgroundColor: "rgba(4, 137, 135, 0.14)",
                                color: "var(--id-teal)",
                              }}
                            >
                              {nie}
                            </span>
                          )}
                          {kemasan && (
                            <span className="text-[11px]" style={{ color: "var(--id-text-muted)" }}>
                              {kemasan}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        {options.length === 0 ? (
                          <span className="text-xs" style={{ color: "var(--id-text-muted)" }}>
                            Standar (Default)
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {options.map((opt) => (
                              <span
                                key={opt.id}
                                className="px-2 py-0.5 rounded text-[11px] font-medium"
                                style={{
                                  backgroundColor: "var(--id-surface-subtle)",
                                  border: "1px solid var(--id-border)",
                                  color: "var(--id-text)",
                                }}
                              >
                                {opt.title}
                                {opt.values && opt.values.length > 0 ? ` (${opt.values.length})` : ""}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex flex-col gap-1">
                          {variants.slice(0, 3).map((v) => (
                            <div key={v.id} className="flex items-center gap-2 text-xs">
                              <span className="font-mono font-semibold" style={{ color: "var(--id-text)" }}>
                                {v.sku || "TANPA-SKU"}
                              </span>
                              <span style={{ color: "var(--id-text-muted)" }}>
                                {v.title || "Default"}
                              </span>
                            </div>
                          ))}
                          {variants.length > 3 && (
                            <span className="text-[11px] font-semibold" style={{ color: "var(--id-primary)" }}>
                              +{variants.length - 3} varian lainnya
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top font-mono text-xs font-semibold" style={{ color: "var(--id-text)" }}>
                        {minPrice === null
                          ? "Belum diatur"
                          : minPrice === maxPrice
                            ? formatIdr(minPrice)
                            : `${formatIdr(minPrice)} - ${formatIdr(maxPrice!)}`}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <span
                          className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold"
                          style={{
                            backgroundColor: isPublished
                              ? "rgba(16, 185, 129, 0.14)"
                              : "rgba(217, 119, 6, 0.14)",
                            color: isPublished ? "#059669" : "#d97706",
                          }}
                        >
                          {isPublished ? "Published" : product.status || "Draft"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top text-right">
                        <a
                          href={`/app/products/${product.id}`}
                          onClick={(e) => {
                            e.preventDefault()
                            navigateTo(`/app/products/${product.id}`)
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                          style={{
                            backgroundColor: "var(--id-surface-subtle)",
                            border: "1px solid var(--id-border)",
                            color: "var(--id-text)",
                          }}
                        >
                          <span>Edit</span>
                          <ArrowUpRightOnBox className="w-3 h-3" />
                        </a>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

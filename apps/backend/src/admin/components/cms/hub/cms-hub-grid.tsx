import type { CmsOverviewResponse, CmsSectionKey } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { formatDateTimeId } from "../../../lib/format"
import { navigateAdmin } from "../../../lib/admin-navigation"
import { CmsIcon, CmsStatusPill } from "../shared"

export interface CmsHubModule {
  key: CmsSectionKey | "articles"
  title: string
  description: string
  href: string
  icon: string
  target: string
}

export const CMS_HUB_MODULES: CmsHubModule[] = [
  { key: "hero_slider", title: "Banner Utama", description: "Banner utama beranda, CTA, warna, dan gambar.", href: "/app/cms/hero-slider", icon: "Sparkles", target: "Beranda" },
  { key: "trust_pillars", title: "Pilar Kepercayaan", description: "4 kartu keunggulan di bawah banner.", href: "/app/cms/trust-pillars", icon: "ShieldCheck", target: "Beranda" },
  { key: "featured_categories", title: "Kategori Beranda", description: "Urutan, nama, dan ikon kategori produk.", href: "/app/cms/featured-categories", icon: "Package", target: "Beranda" },
  { key: "best_deals", title: "Penawaran Spesial", description: "Produk promo manual/otomatis & hitung mundur.", href: "/app/cms/best-deals", icon: "Sparkles", target: "Beranda" },
  { key: "category_showcases", title: "Etalase Kategori", description: "Blok banner kategori + 4 produk.", href: "/app/cms/category-showcases", icon: "PackageCheck", target: "Beranda" },
  { key: "articles", title: "Berita & Edukasi", description: "Artikel edukasi kesehatan & halaman /edukasi.", href: "/app/cms/health-articles", icon: "HeartPulse", target: "Beranda & /edukasi" },
  { key: "top_utility_bar", title: "Bilah Informasi Atas", description: "Bilah informasi teratas di semua halaman.", href: "/app/cms/top-utility-bar", icon: "Clock", target: "Semua halaman" },
  { key: "store_location", title: "Lokasi Toko & CS", description: "Gudang, jam operasional, WhatsApp & email CS.", href: "/app/cms/store-location", icon: "MapPin", target: "/lokasi-toko, Footer, WhatsApp" },
]

function summaryFor(module: CmsHubModule, overview: CmsOverviewResponse | null) {
  if (!overview) return { active: true, line: "Memuat status...", updated: null as string | null }
  if (module.key === "articles") {
    const a = overview.articles
    return { active: a.published > 0, line: `${a.published} terbit • ${a.draft} draf • ${a.featured} unggulan`, updated: null }
  }
  const s = overview.sections.find((x) => x.sectionKey === module.key)
  if (!s) return { active: false, line: "Belum dikonfigurasi", updated: null }
  return { active: s.isEnabled, line: `${s.activeCount} dari ${s.totalCount} item aktif`, updated: s.updatedAt || null }
}

export function CmsHubGrid({ overview }: { overview: CmsOverviewResponse | null }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {CMS_HUB_MODULES.map((m) => {
        const s = summaryFor(m, overview)
        return (
          <button
            key={m.key}
            type="button"
            onClick={() => navigateAdmin(m.href)}
            className="text-left rounded-xl p-4 flex flex-col gap-2.5 cursor-pointer transition-colors hover:border-[var(--id-primary)]"
            style={{ backgroundColor: "var(--id-surface)", border: "1px solid var(--id-border)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--id-tint)", color: "var(--id-primary)" }}>
                <CmsIcon name={m.icon} className="w-4 h-4" />
              </span>
              <CmsStatusPill active={s.active} activeLabel="Tayang" inactiveLabel="Tidak tayang" />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: "var(--id-text)" }}>
                {m.title}
              </p>
              <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: "var(--id-text-muted)" }}>
                {m.description}
              </p>
            </div>
            <p className="text-[11px] font-semibold" style={{ color: "var(--id-teal)" }}>
              {s.line}
            </p>
            <p className="text-[10px] mt-auto" style={{ color: "var(--id-text-muted)" }}>
              Tampil di: {m.target}
              {s.updated ? ` • Diubah ${formatDateTimeId(s.updated)}` : ""}
            </p>
          </button>
        )
      })}
    </div>
  )
}

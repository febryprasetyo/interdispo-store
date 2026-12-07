import type {
  BestDealsConfig,
  CmsArticleRecord,
  CmsShellPayload,
  StoreLocationConfig,
  TopUtilityBarConfig,
} from "@interdispo/shared-types"
import { MOCK_CMS_ARTICLE_SEEDS } from "./cms-articles-mock"
import { MOCK_STORE_BRANDING_POLICIES } from "./unification-mock"

/**
 * Offline CMS fallbacks (mirror apps/backend/src/lib/cms/defaults.ts).
 * Used when SERVER_BACKEND_URL is unset or the backend is unreachable.
 */

export const MOCK_TOP_UTILITY_BAR: TopUtilityBarConfig = {
  enabled: true,
  items: [
    {
      id: "util-akd-akl",
      iconName: "ShieldCheck",
      iconColorClass: "text-brand-teal",
      text: "100% Produk Medis Resmi AKD/AKL Kemenkes RI",
      href: null,
      visibility: "always",
      isActive: true,
      sortOrder: 1,
    },
    {
      id: "util-ongkir",
      iconName: "Truck",
      iconColorClass: "text-brand-sky",
      text: "Gratis Ongkir Min. Rp 250.000 • Kirim Hari Sama",
      href: null,
      visibility: "md",
      isActive: true,
      sortOrder: 2,
    },
    {
      id: "util-cs",
      iconName: "Clock",
      iconColorClass: "text-brand-teal",
      text: "Senin–Jumat 08.00–17.00 WIB | Sabtu 08.00–14.00 WIB",
      href: null,
      visibility: "lg",
      isActive: true,
      sortOrder: 3,
    },
  ],
  statusPill: {
    enabled: true,
    label: "Kirim Instan Gojek / Grab Ready",
    showPulse: true,
    dotColor: "#05B2B0",
  },
}

export const MOCK_STORE_LOCATION: StoreLocationConfig = {
  header: {
    badge: "Official Store Interdispo Indonesia",
    title: "Lokasi Toko Resmi & Gudang Pusat Interdispo",
    description:
      "Seluruh pesanan online dikirim langsung dari Gudang Pusat resmi Interdispo untuk menjamin keaslian produk medis, sterilitas kemasan, dan kecepatan pengiriman ke seluruh Indonesia.",
  },
  warehouseCard: {
    title: "Gudang Pusat & Fulfillment Interdispo",
    subtitle: "Pengiriman Langsung Standar Klinis",
    locationName: "Interdispo — Jakarta",
    address:
      "Jl. Rw. Terate II No.6 Kw. Industri Pulogadung, RW.9, Jatinegara, Kec. Cakung, Kota Jakarta Timur, Daerah Khusus Ibukota Jakarta 13920",
    sameDayHeading: "Jadwal Pengiriman Hari yang Sama (Same-Day)",
    sameDayRules: [
      {
        id: "rule-instant",
        courierLabel: "Gojek / Grab Instant (Jabodetabek):",
        prefixText: "Pembayaran diterima sebelum",
        cutoffTime: "15:00 WIB",
        suffixText: "dikirim di hari yang sama.",
      },
      {
        id: "rule-regular",
        courierLabel: "JNE, SiCepat, J&T & Paxel :",
        prefixText: "Pembayaran diterima sebelum",
        cutoffTime: "17:00 WIB",
        suffixText: "dikirim di hari yang sama.",
      },
    ],
    primaryCta: { label: "Belanja di Katalog Produk", href: "/katalog" },
    secondaryCta: { label: "Lacak Pesanan Saya", href: "/lacak-pesanan" },
  },
  csCard: {
    title: "Jam Operasional & Layanan Pelanggan",
    subtitle: "Konsultasi produk P3K, homecare, & status pesanan",
    schedules: [
      { id: "sch-mon-fri", dayLabel: "Senin – Jumat", hoursLabel: "08:00 – 17:00 WIB", isClosed: false },
      { id: "sch-sat", dayLabel: "Sabtu", hoursLabel: "08:00 – 14:00 WIB", isClosed: false },
      { id: "sch-sun", dayLabel: "Minggu & Hari Libur", hoursLabel: "Tutup", isClosed: true },
    ],
    whatsappDisplay: "0878-3492-8999",
    whatsappNumber: "6287834928999",
    whatsappPrefillMessage: "Halo Interdispo, saya ingin bertanya tentang produk medis resmi.",
    email: "cs@interdispo.id",
    ctaLabel: "Hubungi WhatsApp Resmi Interdispo",
    compactHoursSummary: "Senin – Jumat 08:00 – 17:00, Sabtu 08:00 – 14:00 WIB",
  },
  guaranteesSection: {
    heading: "Jaminan Keaslian Produk Kemenkes RI",
    subheading: "Standar mutu yang selalu kami jaga di setiap pengiriman produk medis Interdispo.",
    items: [
      {
        id: "tg-akd-akl",
        title: "100% Resmi AKD / AKL Kemenkes RI",
        description:
          "Setiap produk medis Interdispo memiliki Nomor Izin Edar resmi yang terverifikasi dan tercetak jelas pada kemasan.",
        iconName: "ShieldCheck",
        sortOrder: 1,
      },
      {
        id: "tg-cdakb",
        title: "Gudang Standar Penyimpanan Medis",
        description:
          "Stok disimpan pada ruangan terkontrol suhu & kelembapan sesuai standar Cara Distribusi Alat Kesehatan yang Baik (CDAKB).",
        iconName: "Building2",
        sortOrder: 2,
      },
      {
        id: "tg-batch-ed",
        title: "Batch Terbaru & Expired Panjang",
        description:
          "Perputaran stok tinggi memastikan produk steril yang Anda terima selalu memiliki masa kedaluwarsa panjang.",
        iconName: "CheckCircle2",
        sortOrder: 3,
      },
      {
        id: "tg-unboxing",
        title: "Garansi Penggantian Video Unboxing",
        description:
          "Perlindungan penuh atas kerusakan pengiriman atau ketidaksesuaian item dengan bukti video unboxing tanpa jeda.",
        iconName: "Video",
        sortOrder: 4,
      },
    ],
  },
}

export const MOCK_BEST_DEALS: BestDealsConfig = {
  enabled: true,
  badgeLabel: "PROMO SPESIAL",
  heading: "Penawaran Spesial Minggu Ini",
  ctaLabel: "Lihat Semua →",
  ctaHref: "/katalog?sort=discount",
  selectionMode: "auto_discount",
  productIds: [],
  maxItems: 5,
  countdownMode: "daily_midnight",
  countdownEndAt: null,
  expiredBehavior: "hide_timer",
}

export const MOCK_FEATURED_CATEGORIES_META = {
  heading: "Kategori Produk Resmi Interdispo",
  ctaLabel: "Lihat Semua Katalog",
  ctaHref: "/katalog",
}

export const MOCK_CMS_ARTICLES: CmsArticleRecord[] = MOCK_CMS_ARTICLE_SEEDS.map((a, index) => ({
  ...a,
  id: `mock-article-${index + 1}`,
  contentHtml: a.contentHtml ?? "",
  externalHref: a.externalHref ?? null,
  publishedAt: a.publishedAt ?? null,
  seoTitle: a.seoTitle ?? null,
  seoDescription: a.seoDescription ?? null,
  createdAt: a.publishedAt ?? "2026-11-20T08:00:00.000Z",
  updatedAt: a.publishedAt ?? "2026-11-20T08:00:00.000Z",
}))

export function mockGetCmsShell(): CmsShellPayload {
  return {
    topUtilityBar: {
      ...MOCK_TOP_UTILITY_BAR,
      items: MOCK_TOP_UTILITY_BAR.items.filter((i) => i.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    },
    contact: MOCK_STORE_LOCATION.csCard,
    branding: MOCK_STORE_BRANDING_POLICIES.branding,
    headerNavLinks: MOCK_STORE_BRANDING_POLICIES.headerNavLinks
      .filter((i) => i.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    footerServiceLinks: MOCK_STORE_BRANDING_POLICIES.footerServiceLinks
      .filter((i) => i.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    businessRules: MOCK_STORE_BRANDING_POLICIES.businessRules,
  }
}

export function mockGetStoreLocation(): StoreLocationConfig {
  return MOCK_STORE_LOCATION
}

export function mockGetCmsArticles(opts: { tag?: string; q?: string } = {}) {
  const q = opts.q?.toLowerCase()
  const published = MOCK_CMS_ARTICLES.filter((a) => a.status === "published")
  const items = published.filter(
    (a) => (!opts.tag || a.tag === opts.tag) && (!q || `${a.title} ${a.excerpt}`.toLowerCase().includes(q))
  )
  return { items, count: items.length, tags: [...new Set(published.map((a) => a.tag))].sort() }
}

export function mockGetCmsArticleBySlug(slug: string) {
  const article = MOCK_CMS_ARTICLES.find((a) => a.slug === slug && a.status === "published")
  if (!article) return null
  return {
    article,
    relatedProducts: [],
    relatedArticles: MOCK_CMS_ARTICLES.filter((a) => a.id !== article.id && a.status === "published").slice(0, 3),
  }
}

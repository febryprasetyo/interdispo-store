import type {
  BestDealsConfig,
  CategoryShowcasesConfig,
  CmsSectionConfigMap,
  FeaturedCategoriesConfig,
  HeroSliderConfig,
  StoreLocationConfig,
  TopUtilityBarConfig,
  TrustPillarsConfig,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { DEFAULT_CMS_ARTICLES } from "./default-articles"
import { storefrontAssetUrl } from "./media-assets"

export { DEFAULT_CMS_ARTICLES }

export const CMS_SECTION_KEYS = [
  "top_utility_bar",
  "hero_slider",
  "trust_pillars",
  "featured_categories",
  "best_deals",
  "category_showcases",
  "store_location",
] as const

const TOP_UTILITY_BAR: TopUtilityBarConfig = {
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

const HERO_SLIDER: HeroSliderConfig = {
  autoplayMs: 6500,
  slides: [
    {
      id: "slide-produk-steril",
      bgColor: "#014EA2",
      dark: true,
      pill: "RESMI IZIN EDAR AKD & AKL KEMENKES RI",
      title: "Perlengkapan Medis Steril & Perawatan Kesehatan Lengkap",
      desc: "Belanja eceran langsung dari gudang resmi Interdispo. Stok real-time, pilihan ukuran lengkap, kirim instan & reguler seluruh Indonesia.",
      cta1Label: "Belanja Sekarang →",
      cta1Href: "/katalog",
      cta2Label: "Jelajahi 6 Kategori",
      cta2Href: "/katalog",
      imgSrc: storefrontAssetUrl("hero-steril-desktop.jpg"),
      imgMobileSrc: storefrontAssetUrl("hero-steril-mobile-v2.jpg"),
      imgAlt: "Perlengkapan Medis Steril Interdispo",
      isActive: true,
      sortOrder: 1,
    },
    {
      id: "slide-p3k-luka",
      bgColor: "#EEF5FC",
      dark: false,
      pill: "PERLENGKAPAN P3K & PERAWATAN LUKA",
      title: "Siaga Merawat Luka Higienis di Rumah",
      desc: "Tersedia PU Wound Dressing waterproof, kasa steril 8/16-ply, plester non woven, elastic bandage & alcohol swab 70%.",
      cta1Label: "Lihat Produk P3K →",
      cta1Href: "/katalog?kategori=wound-care-bedah",
      cta2Label: "Panduan Perawatan Luka",
      cta2Href: "/edukasi/panduan-merawat-luka-steril",
      imgSrc: storefrontAssetUrl("hero-p3k-desktop.jpg"),
      imgMobileSrc: storefrontAssetUrl("hero-p3k-mobile-v2.jpg"),
      imgAlt: "Perlengkapan P3K & Perawatan Luka",
      isActive: true,
      sortOrder: 2,
    },
    {
      id: "slide-terapi-homecare",
      bgColor: "#048987",
      dark: true,
      pill: "TERAPI PERNAPASAN & HOMECARE",
      title: "Nyaman Merawat Keluarga di Rumah Setiap Hari",
      desc: "Nebulizer mask ukuran M & L, nasal oxygen cannula 2m, underpad 60×90 cm daya serap tinggi, dan masker medis 3-ply.",
      cta1Label: "Jelajahi Homecare →",
      cta1Href: "/katalog?kategori=respirasi-oksigen",
      cta2Label: "Cek Area Kirim Instan",
      cta2Href: "/lokasi-toko",
      imgSrc: storefrontAssetUrl("hero-homecare-desktop.jpg"),
      imgMobileSrc: storefrontAssetUrl("hero-homecare-mobile-v2.jpg"),
      imgAlt: "Terapi Pernapasan & Homecare Interdispo",
      isActive: true,
      sortOrder: 3,
    },
  ],
}

const TRUST_PILLARS: TrustPillarsConfig = {
  items: [
    {
      id: "pillar-akd-akl",
      title: "Resmi AKD / AKL Kemenkes",
      description: "100% produk medis terdaftar resmi dengan nomor izin edar transparan.",
      iconName: "ShieldCheck",
      iconBg: "bg-brand-tint",
      iconColor: "text-brand-primary",
      isActive: true,
      sortOrder: 1,
    },
    {
      id: "pillar-stok-realtime",
      title: "Stok Real-Time Anti Batal",
      description: "Reservasi stok otomatis saat checkout untuk mencegah pembatalan sepihak.",
      iconName: "PackageCheck",
      iconBg: "bg-[#ECFDF5]",
      iconColor: "text-brand-teal-dark",
      isActive: true,
      sortOrder: 2,
    },
    {
      id: "pillar-pengiriman",
      title: "Pengiriman Instan & Reguler",
      description: "Tersedia Gojek/Grab Instant 2 jam & ekspedisi seluruh Indonesia.",
      iconName: "Truck",
      iconBg: "bg-brand-tint",
      iconColor: "text-brand-navy",
      isActive: true,
      sortOrder: 3,
    },
    {
      id: "pillar-payment",
      title: "Pembayaran Aman & Resmi",
      description: "QRIS, Virtual Account, dan E-Wallet resmi langsung di halaman tanpa popup.",
      iconName: "Lock",
      iconBg: "bg-[#ECFDF5]",
      iconColor: "text-success",
      isActive: true,
      sortOrder: 4,
    },
  ],
}

const FEATURED_CATEGORY_SEED: Array<[string, string]> = [
  ["infusi-injeksi", "Syringe"],
  ["respirasi-oksigen", "Wind"],
  ["wound-care-bedah", "Cross"],
  ["kateter-perawatan", "Droplets"],
  ["apd-proteksi", "ShieldCheck"],
  ["lab-rapid-test", "FlaskConical"],
]

const FEATURED_CATEGORIES: FeaturedCategoriesConfig = {
  heading: "Kategori Produk Resmi Interdispo",
  ctaLabel: "Lihat Semua Katalog",
  ctaHref: "/katalog",
  items: FEATURED_CATEGORY_SEED.map(([slug, iconName], index) => ({
    id: `featured-${slug}`,
    categorySlug: slug,
    labelOverride: null,
    iconName,
    isActive: true,
    sortOrder: index + 1,
  })),
}

const BEST_DEALS: BestDealsConfig = {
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

const CATEGORY_SHOWCASES: CategoryShowcasesConfig = {
  items: [
    {
      id: "showcase-p3k-luka",
      sectionTitle: "Perlengkapan P3K & Perawatan Luka",
      kiker: "Perlengkapan",
      bannerTitle: "P3K & Luka",
      bannerImage: storefrontAssetUrl("showcase-p3k-luka.jpg"),
      categorySlug: "wound-care-bedah",
      variant: "blue",
      selectionMode: "auto_category",
      productIds: [],
      sourceCategories: [{ slug: "wound-care-bedah", limit: 4 }],
      isActive: true,
      sortOrder: 1,
    },
    {
      id: "showcase-terapi-napas",
      sectionTitle: "Kesehatan Keluarga & Terapi Pernapasan",
      kiker: "Kesehatan &",
      bannerTitle: "Terapi Napas",
      bannerImage: storefrontAssetUrl("showcase-terapi-napas.jpg"),
      categorySlug: "respirasi-oksigen",
      variant: "teal",
      selectionMode: "auto_category",
      productIds: [],
      sourceCategories: [{ slug: "respirasi-oksigen", limit: 4 }],
      isActive: true,
      sortOrder: 2,
    },
    {
      id: "showcase-homecare",
      sectionTitle: "Perlindungan Harian & Perawatan Homecare",
      kiker: "Perlindungan",
      bannerTitle: "Homecare",
      bannerImage: storefrontAssetUrl("showcase-homecare.jpg"),
      categorySlug: "kateter-perawatan",
      variant: "navy",
      selectionMode: "auto_category",
      productIds: [],
      sourceCategories: [{ slug: "kateter-perawatan", limit: 4 }],
      isActive: true,
      sortOrder: 3,
    },
  ],
}

const STORE_LOCATION: StoreLocationConfig = {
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
      "Jl. Rawagelam II No.3, RW.9, Jatinegara, Kec. Cakung, Kota Jakarta Timur, Daerah Khusus Ibukota Jakarta 13930",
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
  faqSection: { heading: "Pertanyaan Umum", items: [] },
}

export const DEFAULT_CMS_SECTIONS: CmsSectionConfigMap = {
  top_utility_bar: TOP_UTILITY_BAR,
  hero_slider: HERO_SLIDER,
  trust_pillars: TRUST_PILLARS,
  featured_categories: FEATURED_CATEGORIES,
  best_deals: BEST_DEALS,
  category_showcases: CATEGORY_SHOWCASES,
  store_location: STORE_LOCATION,
}

/** Returns a deep clone so callers can never mutate the shared baseline. */
export function cloneDefaultSection<K extends keyof CmsSectionConfigMap>(
  key: K
): CmsSectionConfigMap[K] {
  return JSON.parse(JSON.stringify(DEFAULT_CMS_SECTIONS[key])) as CmsSectionConfigMap[K]
}

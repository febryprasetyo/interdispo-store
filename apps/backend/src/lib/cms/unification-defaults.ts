import type {
  BestSellersConfig,
  EdukasiSettingsConfig,
  PaymentSettingsConfig,
  StoreBrandingPoliciesConfig,
  StoreNavLinkItem,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { storefrontAssetUrl } from "./media-assets"

export const STORE_BRANDING_POLICIES_KEY = "store_branding_policies"
export const BEST_SELLERS_KEY = "best_sellers"
export const EDUKASI_SETTINGS_KEY = "edukasi_settings"
export const PAYMENT_SETTINGS_KEY = "payment_settings"

/** Kolom "Informasi" di Footer — padanan struktur OneMed (Tentang, S&K, Pengiriman, Privasi, Garansi, Lokasi, Kontak). */
export const DEFAULT_FOOTER_INFO_LINKS: StoreNavLinkItem[] = [
  { id: "fil-about", label: "Tentang Interdispo", href: "/info/tentang-interdispo", isActive: true, sortOrder: 1 },
  { id: "fil-terms", label: "Syarat & Ketentuan", href: "/info/syarat-ketentuan", isActive: true, sortOrder: 2 },
  {
    id: "fil-shipping",
    label: "Kebijakan Pengiriman & Pengembalian",
    href: "/info/kebijakan-pengiriman",
    isActive: true,
    sortOrder: 3,
  },
  { id: "fil-privacy", label: "Privacy Policy", href: "/info/kebijakan-privasi", isActive: true, sortOrder: 4 },
  { id: "fil-claim", label: "Klaim Retur & Garansi", href: "/lacak-pesanan", isActive: true, sortOrder: 5 },
  { id: "fil-location", label: "Lokasi Toko", href: "/lokasi-toko", isActive: true, sortOrder: 6 },
  { id: "fil-contact", label: "Hubungi Kami", href: "/info/hubungi-kami", isActive: true, sortOrder: 7 },
]

export const DEFAULT_STORE_BRANDING_POLICIES: StoreBrandingPoliciesConfig = {
  branding: {
    storeName: "Interdispo Store",
    logoUrl: storefrontAssetUrl("logo-interdispo.png"),
    logoAlt: "Interdispo",
    footerTagline:
      "Toko resmi Perlengkapan & Alat Kesehatan berizin edar AKD & AKL Kemenkes RI dengan stok real-time langsung dari Gudang Pusat.",
    copyrightText: "© {{year}} PT Internusa Jaya Raya — Interdispo Store. Seluruh hak cipta dilindungi.",
    defaultSeoTitle: "Interdispo Store — Toko Resmi Produk Medis & Alat Kesehatan",
    defaultSeoDescription:
      "Perlengkapan Medis dan Alat Kesehatan Resmi Kemenkes RI (AKD/AKL) langsung dari Interdispo untuk kebutuhan keluarga, P3K, dan homecare.",
  },
  headerNavLinks: [
    { id: "nav-all", label: "Semua Katalog", href: "/katalog", isActive: true, sortOrder: 1 },
    {
      id: "nav-best-sellers",
      label: "Produk Terlaris",
      href: "/katalog?sort=popular",
      isActive: true,
      sortOrder: 2,
    },
    {
      id: "nav-promo",
      label: "Promo Spesial",
      href: "/katalog?sort=discount",
      isActive: true,
      sortOrder: 3,
    },
    {
      id: "nav-newest",
      label: "Produk Terbaru",
      href: "/katalog?sort=newest",
      isActive: true,
      sortOrder: 4,
    },
    { id: "nav-location", label: "Lokasi Toko", href: "/lokasi-toko", isActive: true, sortOrder: 5 },
    { id: "nav-tracking", label: "Lacak Pesanan", href: "/lacak-pesanan", isActive: true, sortOrder: 6 },
    { id: "nav-edukasi", label: "Edukasi", href: "/edukasi", isActive: true, sortOrder: 7 },
  ],
  footerServiceLinks: [
    {
      id: "fsl-track",
      label: "Lacak Status Pesanan (Tanpa Perlu Login)",
      href: "/lacak-pesanan",
      isActive: true,
      sortOrder: 1,
    },
    {
      id: "fsl-order-tax",
      label: "Cara Pemesanan & Faktur Pajak Medis",
      href: "/info/cara-pemesanan-faktur-pajak",
      isActive: true,
      sortOrder: 2,
    },
    {
      id: "fsl-edukasi",
      label: "Artikel & Edukasi Kesehatan",
      href: "/edukasi",
      isActive: true,
      sortOrder: 3,
    },
  ],
  footerInfoLinks: DEFAULT_FOOTER_INFO_LINKS,
  businessRules: {
    freeShippingThreshold: 250000,
    shippingInsuranceFee: 3500,
    lowStockThreshold: 10,
    returnClaimWindowHours: 48,
    loyalty: {
      pointsEnabled: true,
      earnRupiahPerPoint: 10000,
      pointValueRupiah: 100,
      minRedeemPoints: 50,
      maxRedeemPercent: 50,
      expiryMonths: 12,
    },
  },
  policies: {
    pdpShippingSummary:
      "Kirim Same-Day via Gojek/Grab Instant & JNE/SiCepat/J&T ke seluruh Indonesia",
    pdpWhatsappTemplate:
      "Halo Interdispo CS, saya ingin menanyakan produk:\n- Produk: {{title}}\n- Varian: {{variant}}\n- SKU: {{sku}}\n- Izin Edar: {{nie}}\nApakah stok siap kirim hari ini?",
    defaultStorageGuide:
      "Simpan di tempat sejuk dan kering pada suhu ruang 15°C – 30°C, hindari paparan sinar matahari langsung dan kelembapan tinggi agar kualitas sterilitas tetap terjaga.",
    medicalSafetyNotice:
      "Periksa keutuhan segel kemasan dan tanggal kedaluwarsa sebelum digunakan. Produk medis sekali pakai (disposable) tidak boleh digunakan ulang untuk mencegah risiko infeksi silang.",
    unboxingPolicyTitle: "Kebijakan Garansi & Komplain Video Unboxing Paket",
    unboxingPolicyBody:
      "Demi keamanan produk kesehatan steril, seluruh klaim kekurangan item, kerusakan kemasan pengiriman, atau kesalahan varian wajib melampirkan video unboxing utuh tanpa jeda sejak paket masih tersegel beserta label resi Interdispo.",
    unboxingPolicyPoints: [
      "Batas waktu pengajuan klaim maksimal 2 × 24 jam setelah status paket diterima kurir.",
      "Produk medis yang segel sterilnya sudah dibuka oleh pembeli tidak dapat dikembalikan demi standar higienitas medis.",
      "Tim CS WhatsApp Interdispo siap membantu proses penggantian unit baru secara cepat jika kesalahan berasal dari gudang atau kurir berasuransi.",
    ],
    checkoutTermsLabel: "Saya menyetujui Syarat & Ketentuan serta Kebijakan Video Unboxing Paket.",
    checkoutTermsDescription:
      "Demi standar mutu perlengkapan medis steril, komplain kekurangan atau kerusakan wajib menyertakan video unboxing utuh tanpa jeda sejak paket tersegel.",
    returnReviewSla: "1x24 jam kerja",
    returnReasons: [
      "Barang rusak / pecah saat diterima",
      "Produk tidak sesuai pesanan",
      "Jumlah barang kurang",
      "Segel / kemasan steril terbuka",
      "Produk mendekati / lewat kedaluwarsa",
    ],
    cartFreeShippingUnlockedText:
      "Stok aman (Zero Oversell) • Gratis Ongkir Reguler aktif!",
    cartEmptyDescription:
      "Temukan perlengkapan medis steril resmi Kemenkes RI (AKD/AKL) untuk kebutuhan rumah & klinik Anda.",
    pdpGuaranteeSummary:
      "Stok real-time anti batal & garansi penggantian dengan video unboxing",
    shippingInsuranceTitle:
      "Asuransi Pengiriman Produk Medis",
    shippingInsuranceDescription:
      "Proteksi penuh 100% terhadap kerusakan kemasan steril atau kehilangan selama perjalanan kurir.",
    instantCourierPinpointHint:
      "Kurir instan Gojek & Grab memerlukan titik maps agar driver langsung menuju pintu masuk tujuan tanpa tersasar.",
    orderPaidStatusNote:
      "Paket dikemas steril di Gudang Pusat",
    loyaltyPointsLabel:
      "Poin Dispo",
  },
}

export const DEFAULT_BEST_SELLERS: BestSellersConfig = {
  enabled: true,
  heading: "Produk Terlaris Interdispo",
  subheading: "10 produk dengan penjualan terbanyak di seluruh Indonesia",
  ctaLabel: "Lihat Semua →",
  ctaHref: "/katalog?sort=popular",
  selectionMode: "auto_popular",
  productIds: [],
  maxItems: 10,
}

export const DEFAULT_EDUKASI_SETTINGS: EdukasiSettingsConfig = {
  homepageHeading: "Berita & Edukasi Kesehatan Interdispo",
  homepageCtaLabel: "Lihat Semua Artikel →",
  pageBadge: "Edukasi Kesehatan Interdispo",
  pageTitle: "Berita & Edukasi Kesehatan",
  pageDescription:
    "Panduan praktis dari Tim Klinis Interdispo untuk merawat keluarga di rumah dengan perlengkapan medis yang tepat.",
  seoTitle: "Berita & Edukasi Kesehatan | Interdispo Store",
  seoDescription:
    "Artikel edukasi kesehatan dari Tim Klinis Interdispo: perawatan luka, terapi pernapasan, perlengkapan P3K, dan tips homecare.",
}

/** Logo bawaan tiap kanal pembayaran (Garage `storefront-assets/payment/`). */
export const PAYMENT_CHANNEL_LOGO_FILES: Record<string, string> = {
  qris: "qris.svg",
  gopay: "gopay.svg",
  shopeepay: "shopeepay.svg",
  va_bca: "bca.svg",
  va_mandiri: "mandiri.svg",
  va_bni: "bni.svg",
  va_bri: "bri.svg",
  va_permata: "permata.svg",
  va_cimb: "cimb-niaga.svg",
  va_bsi: "bsi.svg",
  va_danamon: "danamon.svg",
  va_seabank: "seabank.svg",
  va_saqu: "bank-saqu.svg",
  va_other: "other.svg",
}

/** URL logo bawaan untuk kanal; string kosong bila kanal tidak dikenal. */
export function defaultPaymentChannelLogoUrl(channelId: string): string {
  const file = PAYMENT_CHANNEL_LOGO_FILES[channelId]
  return file ? storefrontAssetUrl(`payment/${file}`) : ""
}

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettingsConfig = {
  channels: [
    {
      id: "qris",
      group: "qris",
      label: "QRIS — Semua E-Wallet & m-Banking",
      shortBadge: "QRIS",
      badgeColor: "bg-[#01244D] text-white",
      subtitle: "Scan langsung dari GoPay, OVO, DANA, ShopeePay, BCA Mobile, Livin', BRImo",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Pembayaran instan via mobile banking & dompet digital seluruh Indonesia.",
      enabled: true,
      sortOrder: 1,
    },
    {
      id: "va_bca",
      group: "va",
      label: "BCA Virtual Account",
      shortBadge: "BCA",
      badgeColor: "bg-[#014EA2] text-white",
      subtitle: "Transfer via m-BCA, myBCA, KlikBCA, atau ATM BCA",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Verifikasi otomatis untuk transfer B2B Rumah Sakit, Klinik, dan Apotek.",
      enabled: true,
      sortOrder: 2,
    },
    {
      id: "va_mandiri",
      group: "va",
      label: "Mandiri Bill / Virtual Account",
      shortBadge: "MANDIRI",
      badgeColor: "bg-[#01244D] text-white",
      subtitle: "Bayar via Livin' by Mandiri atau ATM Mandiri (Multipayment)",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Kanal pembayaran korporasi & pengadaan fasilitas kesehatan.",
      enabled: true,
      sortOrder: 3,
    },
    {
      id: "va_bni",
      group: "va",
      label: "BNI Virtual Account",
      shortBadge: "BNI",
      badgeColor: "bg-[#048987] text-white",
      subtitle: "Transfer via wondr by BNI, BNI Mobile Banking, atau ATM BNI",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Transfer Virtual Account BNI dengan konfirmasi otomatis via webhook.",
      enabled: true,
      sortOrder: 4,
    },
    {
      id: "va_bri",
      group: "va",
      label: "BRI Virtual Account (BRIVA)",
      shortBadge: "BRI",
      badgeColor: "bg-[#014EA2] text-white",
      subtitle: "Transfer via BRImo, Internet Banking BRI, atau ATM BRI",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Mendukung pembayaran dari seluruh jaringan BRI & BRImo.",
      enabled: true,
      sortOrder: 5,
    },
    {
      id: "va_permata",
      group: "va",
      label: "Permata Virtual Account",
      shortBadge: "PERMATA",
      badgeColor: "bg-[#15803D] text-white",
      subtitle: "Transfer via PermataME atau jaringan ATM Bersama / Prima",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Transfer Virtual Account Bank Permata & jaringan Prima.",
      enabled: true,
      sortOrder: 6,
    },
    {
      id: "gopay",
      group: "ewallet",
      label: "GoPay",
      shortBadge: "GOPAY",
      badgeColor: "bg-[#048987] text-white",
      subtitle: "Buka langsung aplikasi Gojek/GoPay atau scan kode QR",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Checkout cepat menggunakan aplikasi Gojek / GoPay.",
      enabled: true,
      sortOrder: 7,
    },
    {
      id: "shopeepay",
      group: "ewallet",
      label: "ShopeePay",
      shortBadge: "SHOPEE",
      badgeColor: "bg-[#DD0E1A] text-white",
      subtitle: "Buka langsung aplikasi ShopeePay atau scan kode QR",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Deep-link & QR checkout melalui aplikasi ShopeePay.",
      enabled: true,
      sortOrder: 8,
    },
    {
      id: "va_cimb",
      group: "va",
      label: "CIMB Niaga Virtual Account",
      shortBadge: "CIMB",
      badgeColor: "#B91C1C",
      subtitle: "Transfer via OCTO Mobile, OCTO Clicks, atau ATM CIMB",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Verifikasi otomatis Virtual Account Bank CIMB Niaga.",
      enabled: true,
      sortOrder: 9,
    },
    {
      id: "va_bsi",
      group: "va",
      label: "BSI Virtual Account",
      shortBadge: "BSI",
      badgeColor: "#048987",
      subtitle: "Transfer via BYOND by BSI, BSI Mobile, atau ATM BSI",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Verifikasi otomatis Virtual Account Bank Syariah Indonesia.",
      enabled: true,
      sortOrder: 10,
    },
    {
      id: "va_danamon",
      group: "va",
      label: "Danamon Virtual Account",
      shortBadge: "DANAMON",
      badgeColor: "#D97706",
      subtitle: "Transfer via D-Bank PRO atau jaringan ATM Bersama / Prima",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Transfer Virtual Account Bank Danamon melalui jaringan Permata/Prima.",
      enabled: true,
      sortOrder: 11,
    },
    {
      id: "va_seabank",
      group: "va",
      label: "SeaBank Virtual Account",
      shortBadge: "SEABANK",
      badgeColor: "#EA580C",
      subtitle: "Transfer via aplikasi SeaBank (gratis biaya admin transfer VA)",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Transfer Virtual Account SeaBank melalui jaringan Permata/Prima.",
      enabled: true,
      sortOrder: 12,
    },
    {
      id: "va_saqu",
      group: "va",
      label: "Bank Saqu Virtual Account",
      shortBadge: "SAQU",
      badgeColor: "#0F172A",
      subtitle: "Transfer via aplikasi Bank Saqu atau ATM Bersama / Prima",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Transfer Virtual Account Bank Saqu melalui jaringan Permata/Prima.",
      enabled: true,
      sortOrder: 13,
    },
    {
      id: "va_other",
      group: "va",
      label: "Bank Lainnya (ATM Bersama / Prima)",
      shortBadge: "LAINNYA",
      badgeColor: "#15803D",
      subtitle: "Transfer dari bank lain di Indonesia via Virtual Account Permata",
      feeLabel: "",
      settlement: "T+1 Hari Kerja",
      description: "Transfer Virtual Account untuk seluruh bank lainnya di Indonesia.",
      enabled: true,
      sortOrder: 14,
    },
  ],
  qrisExpiryMinutes: 15,
  ewalletExpiryMinutes: 15,
  vaExpiryMinutes: 120,
  autoCancelOnExpiry: true,
}

export { DEFAULT_STATIC_PAGES } from "./static-page-defaults"

export function cloneUnificationDefault<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

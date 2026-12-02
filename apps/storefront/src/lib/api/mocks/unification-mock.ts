import type {
  BestSellersConfig,
  EdukasiSettingsConfig,
  PaymentChannelConfig,
  StaticPageRecord,
  StoreBrandingPoliciesConfig,
  StoreSettingsPublicPayload,
} from "@interdispo/shared-types"
import { mockGetStoreConfig } from "./store-config-mock"

/**
 * Offline fallbacks for Storefront Unification (mirrors apps/backend/src/lib/cms/unification-defaults.ts).
 */

export const MOCK_STORE_BRANDING_POLICIES: StoreBrandingPoliciesConfig = {
  branding: {
    storeName: "Interdispo Store",
    logoUrl: "/images/logo-interdispo.png",
    logoAlt: "Interdispo",
    footerTagline:
      "Toko resmi Perlengkapan & Alat Kesehatan berizin edar AKD & AKL Kemenkes RI dengan stok real-time langsung dari Gudang Pusat.",
    copyrightText: "© {{year}} Interdispo Store. Seluruh hak cipta dilindungi.",
    defaultSeoTitle: "Interdispo Store — Toko Resmi Produk Medis & Alat Kesehatan",
    defaultSeoDescription:
      "Perlengkapan Medis dan Alat Kesehatan Resmi Kemenkes RI (AKD/AKL) langsung dari Interdispo untuk kebutuhan keluarga, P3K, dan homecare.",
  },
  headerNavLinks: [
    { id: "nav-all", label: "Semua Katalog", href: "/katalog", isActive: true, sortOrder: 1 },
    { id: "nav-popular", label: "Produk Terlaris", href: "/katalog?sort=popular", isActive: true, sortOrder: 2 },
    { id: "nav-promo", label: "Promo Spesial", href: "/katalog?sort=discount", isActive: true, sortOrder: 3 },
    { id: "nav-newest", label: "Produk Terbaru", href: "/katalog?sort=newest", isActive: true, sortOrder: 4 },
    { id: "nav-warehouse", label: "Lokasi Gudang", href: "/lokasi-toko", isActive: true, sortOrder: 5 },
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
      id: "fsl-shipping",
      label: "Pengiriman Instan Kurir & Cargo Luar Kota",
      href: "/info/pengiriman-instan-cargo",
      isActive: true,
      sortOrder: 3,
    },
    {
      id: "fsl-return",
      label: "Kebijakan Retur Kemasan Steril & Garansi",
      href: "/info/kebijakan-retur-garansi",
      isActive: true,
      sortOrder: 4,
    },
    {
      id: "fsl-terms",
      label: "Syarat & Ketentuan Belanja",
      href: "/info/syarat-ketentuan",
      isActive: true,
      sortOrder: 5,
    },
    {
      id: "fsl-privacy",
      label: "Kebijakan Privasi Pelanggan",
      href: "/info/kebijakan-privasi",
      isActive: true,
      sortOrder: 6,
    },
    {
      id: "fsl-warehouse",
      label: "Lokasi Gudang Logistik & Pusat Pengambilan",
      href: "/lokasi-toko",
      isActive: true,
      sortOrder: 7,
    },
    {
      id: "fsl-edukasi",
      label: "Artikel & Edukasi Kesehatan",
      href: "/edukasi",
      isActive: true,
      sortOrder: 8,
    },
  ],
  businessRules: {
    freeShippingThreshold: 250000,
    shippingInsuranceFee: 3500,
    lowStockThreshold: 10,
    returnClaimWindowHours: 48,
  },
  policies: {
    pdpShippingSummary: "Kirim Same-Day via Gojek/Grab Instant & JNE/SiCepat/J&T ke seluruh Indonesia",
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
  },
}

export const MOCK_BEST_SELLERS: BestSellersConfig = {
  enabled: true,
  heading: "Produk Terlaris Interdispo",
  subheading: "10 produk dengan penjualan terbanyak di seluruh Indonesia",
  ctaLabel: "Lihat Semua →",
  ctaHref: "/katalog?sort=popular",
  selectionMode: "auto_popular",
  productIds: [],
  maxItems: 10,
}

export const MOCK_EDUKASI_SETTINGS: EdukasiSettingsConfig = {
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

const MOCK_PAYMENT_CHANNELS: PaymentChannelConfig[] = [
  {
    id: "qris",
    group: "qris",
    label: "QRIS — Semua E-Wallet & m-Banking",
    shortBadge: "QRIS",
    badgeColor: "bg-[#01244D] text-white",
    subtitle: "Scan langsung dari GoPay, OVO, DANA, ShopeePay, BCA Mobile, Livin', BRImo",
    feeLabel: "MDR 0,7%",
    settlement: "T+1 Hari Kerja",
    description: "Pembayaran instan via mobile banking & dompet digital seluruh Indonesia.",
    enabled: true,
    sortOrder: 1,
  },
]

export const MOCK_STATIC_PAGES: StaticPageRecord[] = [
  {
    id: "mock-page-order-tax",
    slug: "cara-pemesanan-faktur-pajak",
    title: "Cara Pemesanan & Pengajuan Faktur Pajak Medis",
    badge: "Panduan Pelanggan",
    contentHtml:
      "<h2>Langkah Pemesanan Produk Medis</h2><ol><li>Pilih perlengkapan medis dan varian ukuran yang sesuai di <strong>Katalog Produk</strong>.</li><li>Tambahkan ke keranjang, isi alamat pengiriman secara lengkap, dan pilih kurir instan atau reguler.</li><li>Selesaikan pembayaran melalui QRIS, Virtual Account, atau E-Wallet resmi.</li></ol><h2>Permintaan Faktur Pajak (PPN)</h2><p>Untuk pembelian atas nama klinik, apotek, atau fasilitas kesehatan yang membutuhkan faktur pajak, silakan kirimkan nomor pesanan beserta dokumen NPWP melalui layanan WhatsApp Customer Service maksimal pada hari yang sama setelah pembayaran terkonfirmasi.</p>",
    seoTitle: "Cara Pemesanan & Faktur Pajak | Interdispo Store",
    seoDescription: "Panduan cara pemesanan perlengkapan medis resmi serta pengajuan faktur pajak di Interdispo Store.",
    status: "published",
    updatedBy: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "mock-page-shipping",
    slug: "pengiriman-instan-cargo",
    title: "Kebijakan Pengiriman Instan & Cargo Seluruh Indonesia",
    badge: "Logistik & Pengiriman",
    contentHtml:
      "<h2>Pengiriman Hari yang Sama (Same-Day)</h2><p>Pesanan dikirim langsung dari Gudang Pusat Interdispo di Kawasan Industri Pulogadung, Jakarta Timur dengan standar penyimpanan CDAKB.</p><ul><li><strong>Gojek / Grab Instant (Jabodetabek):</strong> Pembayaran terkonfirmasi sebelum 15:00 WIB dikirim di hari yang sama.</li><li><strong>Ekspedisi Reguler &amp; Cargo (JNE, SiCepat, J&amp;T, Paxel):</strong> Pembayaran sebelum 17:00 WIB diproses di hari yang sama.</li></ul>",
    seoTitle: "Pengiriman Instan & Cargo | Interdispo Store",
    seoDescription: "Informasi jadwal pengiriman instan Gojek/Grab dan ekspedisi reguler dari Gudang Pusat Interdispo.",
    status: "published",
    updatedBy: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "mock-page-returns",
    slug: "kebijakan-retur-garansi",
    title: "Kebijakan Retur Kemasan Steril & Garansi Penggantian",
    badge: "Garansi & Retur",
    contentHtml:
      "<h2>Syarat Klaim Retur &amp; Penggantian Produk</h2><p>Demi menjaga keamanan serta sterilitas perlengkapan kesehatan, pengajuan komplain kekurangan item, kerusakan kemasan saat pengiriman, atau ketidaksesuaian varian wajib memenuhi ketentuan berikut:</p><ul><li>Melampirkan <strong>video unboxing utuh tanpa jeda</strong> sejak paket masih tersegel beserta label resi Interdispo.</li><li>Pengajuan dilakukan maksimal <strong>2 × 24 jam</strong> setelah status pesanan tercatat diterima oleh kurir.</li><li>Produk medis dengan segel steril yang telah dibuka oleh pembeli tidak dapat ditukar atau dikembalikan demi standar higienitas medis.</li></ul>",
    seoTitle: "Kebijakan Retur & Garansi | Interdispo Store",
    seoDescription: "Syarat garansi penggantian unit dan prosedur klaim retur dengan video unboxing di Interdispo Store.",
    status: "published",
    updatedBy: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "mock-page-terms",
    slug: "syarat-ketentuan",
    title: "Syarat & Ketentuan Belanja Interdispo Store",
    badge: "Ketentuan Layanan",
    contentHtml:
      "<h2>Ketentuan Umum</h2><p>Dengan melakukan pemesanan melalui situs Interdispo Store, pelanggan menyetujui seluruh ketentuan transaksi, ketersediaan stok real-time, serta aturan pengiriman perlengkapan medis resmi.</p>",
    seoTitle: "Syarat & Ketentuan | Interdispo Store",
    seoDescription: "Syarat dan ketentuan transaksi, reservasi stok, pembayaran, dan penggunaan produk medis di Interdispo Store.",
    status: "published",
    updatedBy: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "mock-page-privacy",
    slug: "kebijakan-privasi",
    title: "Kebijakan Privasi Pelanggan Interdispo",
    badge: "Privasi & Keamanan",
    contentHtml:
      "<h2>Perlindungan Data Pribadi</h2><p>Interdispo menjaga kerahasiaan data pribadi pelanggan termasuk nama, alamat pengiriman, nomor telepon, dan alamat email yang digunakan untuk keperluan pemrosesan pesanan, penerbitan resi kurir, serta layanan purna jual.</p>",
    seoTitle: "Kebijakan Privasi | Interdispo Store",
    seoDescription: "Komitmen perlindungan data pribadi dan keamanan transaksi pelanggan di Interdispo Store.",
    status: "published",
    updatedBy: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
]

export function mockGetStoreSettings(): StoreSettingsPublicPayload {
  const storeConfig = mockGetStoreConfig()
  return {
    branding: MOCK_STORE_BRANDING_POLICIES.branding,
    businessRules: MOCK_STORE_BRANDING_POLICIES.businessRules,
    policies: MOCK_STORE_BRANDING_POLICIES.policies,
    edukasiSettings: MOCK_EDUKASI_SETTINGS,
    paymentMethods: MOCK_PAYMENT_CHANNELS,
    shippingPartners: storeConfig.shippingPartners,
    paymentMode: "mock",
    shippingMode: "mock",
  }
}

export function mockGetStaticPageBySlug(slug: string): StaticPageRecord | null {
  return MOCK_STATIC_PAGES.find((p) => p.slug === slug && p.status === "published") ?? null
}

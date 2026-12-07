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
    copyrightText: "© {{year}} PT Internusa Jaya Raya — Interdispo Store. Seluruh hak cipta dilindungi.",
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
      id: "fsl-edukasi",
      label: "Artikel & Edukasi Kesehatan",
      href: "/edukasi",
      isActive: true,
      sortOrder: 3,
    },
  ],
  footerInfoLinks: [
    { id: "fil-about", label: "Tentang Interdispo", href: "/info/tentang-interdispo", isActive: true, sortOrder: 1 },
    { id: "fil-terms", label: "Syarat & Ketentuan", href: "/info/syarat-ketentuan", isActive: true, sortOrder: 2 },
    {
      id: "fil-shipping",
      label: "Kebijakan Pengiriman & Pengembalian",
      href: "/info/kebijakan-pengiriman",
      isActive: true,
      sortOrder: 3,
    },
    { id: "fil-privacy", label: "Kebijakan Privasi", href: "/info/kebijakan-privasi", isActive: true, sortOrder: 4 },
    { id: "fil-claim", label: "Klaim Retur & Garansi", href: "/lacak-pesanan", isActive: true, sortOrder: 5 },
    { id: "fil-location", label: "Lokasi Gudang", href: "/lokasi-toko", isActive: true, sortOrder: 6 },
    { id: "fil-contact", label: "Hubungi Kami", href: "/info/hubungi-kami", isActive: true, sortOrder: 7 },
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
    slug: "kebijakan-pengiriman",
    title: "Kebijakan Pengiriman & Pengembalian",
    badge: "Pengiriman & Pengembalian",
    contentHtml:
      "<h2>Pengiriman</h2><p>Pesanan dikirim langsung dari Gudang Pusat Interdispo (PT Internusa Jaya Raya) di Kawasan Industri Pulogadung, Jakarta Timur dengan standar penyimpanan CDAKB.</p><ul><li><strong>Gojek / Grab Instant (Jabodetabek):</strong> Pembayaran terkonfirmasi sebelum 15.00 WIB dikirim di hari yang sama.</li><li><strong>Ekspedisi Reguler &amp; Cargo (JNE, SiCepat, J&amp;T, Paxel):</strong> Pembayaran sebelum 17.00 WIB diproses di hari kerja yang sama (Jabodetabek 1–3 hari kerja; Luar Jabodetabek 3–7 hari kerja).</li></ul><h2>Ketentuan Pengembalian, Retur Kemasan Steril, &amp; Refund</h2><ul><li><strong>Refund Stok Habis / Pembatalan:</strong> Proses 1–3 hari kerja (kartu kredit 14–30 hari).</li><li><strong>Klaim Retur:</strong> Maksimal 48 jam setelah diterima dan wajib video unboxing utuh tanpa jeda. Produk steril yang segel pabriknya sudah dibuka tidak dapat dikembalikan kecuali cacat produksi resmi. Hubungi WhatsApp CS 0878-3492-8999.</li></ul>",
    seoTitle: "Kebijakan Pengiriman & Pengembalian | Interdispo Store",
    seoDescription: "Informasi jadwal pengiriman instan Gojek/Grab, ekspedisi reguler/cargo, retur kemasan steril, dan refund di Interdispo Store.",
    status: "published",
    updatedBy: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "mock-page-terms",
    slug: "syarat-ketentuan",
    title: "Syarat & Ketentuan",
    badge: "Ketentuan Layanan",
    contentHtml:
      "<h2>INFORMASI MENGENAI KAMI</h2><p>Situs resmi <strong>Interdispo Store</strong> (interdispo.id) dimiliki dan dioperasikan oleh <strong>PT Internusa Jaya Raya</strong> dari Gudang Pusat berstandar CDAKB di Jl. Rw. Terate II No.6, Kawasan Industri Pulogadung, Jakarta Timur. Pertanyaan dapat dikirim ke <strong>cs@interdispo.id</strong> atau WhatsApp <strong>0878-3492-8999</strong>.</p>" +
      "<h2>SISTEM PELAYANAN</h2><p>Pemesanan online buka 24 jam (Guest Checkout maupun Member). Customer Service melayani <strong>Senin – Jumat: 08.00 – 17.00 WIB | Sabtu: 08.00 – 14.00 WIB</strong>. Stok dikunci otomatis secara real-time saat checkout. Pembatalan diajukan manual sebelum diserahkan ke kurir; penukaran/retur diproses terpusat ke Gudang Pulogadung sesuai Kebijakan Pengiriman &amp; Pengembalian (/info/kebijakan-pengiriman).</p>" +
      "<h2>GAMBARAN DAN KONDISI PRODUK</h2><p>Produk dikirim baru, tersegel resmi pabrik, dan bermasa kedaluwarsa panjang. Perbedaan warna layar bukan dasar klaim. Pembeli wajib memastikan kesesuaian detail &amp; izin edar AKD/AKL sebelum checkout serta menggunakan produk sesuai petunjuk kemasan/tenaga medis.</p>" +
      "<h2>HARGA</h2><p>Jika terjadi kesalahan harga/informasi akibat typo atau perubahan pemasok, Interdispo Store berhak menolak atau membatalkan pesanan termasuk yang sudah dibayar (dengan pengembalian dana penuh).</p>" +
      "<h2>PENGIRIMAN</h2><p>Pembayaran terkonfirmasi sebelum 15.00 WIB (Instan Gojek/Grab Jabodetabek) atau 17.00 WIB (Reguler/Cargo JNE, SiCepat, J&amp;T, Paxel) dikirim di hari kerja yang sama. Tersedia opsi Asuransi Pengiriman Produk Medis (+ Rp 3.500). Klaim wajib diajukan maksimal 48 jam disertai video unboxing tanpa jeda. Resi dapat dilacak di /lacak-pesanan.</p>",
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
  {
    id: "mock-page-about",
    slug: "tentang-interdispo",
    title: "Tentang Interdispo Store",
    badge: "Profil Perusahaan",
    contentHtml:
      "<p><strong>Interdispo Store</strong> (interdispo.id) adalah toko online resmi perlengkapan medis dan alat kesehatan yang dimiliki dan dioperasikan oleh <strong>PT Internusa Jaya Raya</strong>.</p>" +
      "<h2>GUDANG PUSAT BERSTANDAR CDAKB</h2><p>Pesanan dikirim langsung dari Gudang Pusat di Kawasan Industri Pulogadung, Jakarta Timur sesuai standar Cara Distribusi Alat Kesehatan yang Baik (CDAKB).</p>" +
      "<h2>PRODUK RESMI BERIZIN EDAR</h2><p>Seluruh produk memiliki izin edar resmi Kemenkes RI (AKD/AKL), baru, dan tersegel pabrik, untuk kebutuhan individu maupun fasilitas kesehatan (B2B, e-Faktur PPN).</p>",
    seoTitle: "Tentang Interdispo Store | PT Internusa Jaya Raya",
    seoDescription: "Profil Interdispo Store oleh PT Internusa Jaya Raya: toko resmi alat kesehatan berizin AKD/AKL Kemenkes RI.",
    status: "published",
    updatedBy: null,
    createdAt: "2026-12-07T00:00:00.000Z",
    updatedAt: "2026-12-07T00:00:00.000Z",
  },
  {
    id: "mock-page-contact",
    slug: "hubungi-kami",
    title: "Hubungi Kami",
    badge: "Layanan Pelanggan",
    contentHtml:
      "<h2>KONTAK RESMI</h2><ul><li><strong>WhatsApp CS:</strong> 0878-3492-8999</li><li><strong>Email:</strong> cs@interdispo.id</li></ul>" +
      "<h2>JAM OPERASIONAL</h2><ul><li><strong>Senin – Jumat:</strong> 08.00 – 17.00 WIB</li><li><strong>Sabtu:</strong> 08.00 – 14.00 WIB</li><li><strong>Minggu &amp; Hari Libur Nasional:</strong> Tutup</li></ul>" +
      "<h2>ALAMAT GUDANG PUSAT</h2><p><strong>PT Internusa Jaya Raya — Interdispo Store</strong><br>Jl. Rw. Terate II No.6, Kawasan Industri Pulogadung, RW.9, Jatinegara, Kec. Cakung, Kota Jakarta Timur, DKI Jakarta 13920</p>",
    seoTitle: "Hubungi Kami | Interdispo Store",
    seoDescription: "Kontak resmi Interdispo Store: WhatsApp CS, email, jam operasional, dan alamat Gudang Pusat.",
    status: "published",
    updatedBy: null,
    createdAt: "2026-12-07T00:00:00.000Z",
    updatedAt: "2026-12-07T00:00:00.000Z",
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

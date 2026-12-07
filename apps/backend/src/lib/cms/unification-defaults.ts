import type {
  BestSellersConfig,
  EdukasiSettingsConfig,
  PaymentSettingsConfig,
  StaticPageUpsertPayload,
  StoreBrandingPoliciesConfig,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export const STORE_BRANDING_POLICIES_KEY = "store_branding_policies"
export const BEST_SELLERS_KEY = "best_sellers"
export const EDUKASI_SETTINGS_KEY = "edukasi_settings"
export const PAYMENT_SETTINGS_KEY = "payment_settings"

export const DEFAULT_STORE_BRANDING_POLICIES: StoreBrandingPoliciesConfig = {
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
    { id: "nav-location", label: "Lokasi Gudang", href: "/lokasi-toko", isActive: true, sortOrder: 5 },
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
      label: "Kebijakan Pengiriman & Pengembalian",
      href: "/info/kebijakan-pengiriman",
      isActive: true,
      sortOrder: 3,
    },
    {
      id: "fsl-terms",
      label: "Syarat & Ketentuan Belanja",
      href: "/info/syarat-ketentuan",
      isActive: true,
      sortOrder: 4,
    },
    {
      id: "fsl-privacy",
      label: "Kebijakan Privasi Pelanggan",
      href: "/info/kebijakan-privasi",
      isActive: true,
      sortOrder: 5,
    },
    {
      id: "fsl-warehouse",
      label: "Lokasi Gudang Logistik & Pusat Pengambilan",
      href: "/lokasi-toko",
      isActive: true,
      sortOrder: 6,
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

export const DEFAULT_STATIC_PAGES: StaticPageUpsertPayload[] = [
  {
    slug: "cara-pemesanan-faktur-pajak",
    title: "Cara Pemesanan & Faktur Pajak Medis",
    badge: "Panduan Pembelian",
    contentHtml:
      "<p>Belanja perlengkapan medis dan alat kesehatan resmi Kemenkes RI di Interdispo Store dapat dilakukan oleh pelanggan individu maupun fasilitas kesehatan (klinik, apotek, rumah sakit) tanpa batas minimum pesanan.</p>" +
      "<h2>Langkah Pemesanan Online</h2>" +
      "<ol><li>Pilih produk medis serta ukuran atau kemasan yang sesuai di halaman <strong>Katalog Produk</strong>.</li>" +
      "<li>Tambahkan ke keranjang, lalu lengkapi alamat pengiriman dan pilih kurir instan atau reguler.</li>" +
      "<li>Selesaikan pembayaran melalui QRIS, Virtual Account, atau E-Wallet resmi pada halaman pembayaran.</li></ol>" +
      "<h2>Permintaan Faktur Pajak (PPN)</h2>" +
      "<p>Untuk kebutuhan pengadaan B2B atau klinik yang memerlukan e-Faktur PPN, silakan cantumkan NPWP perusahaan dan alamat email korespondensi pajak melalui WhatsApp CS Interdispo setelah pesanan berstatus lunas.</p>",
    seoTitle: "Cara Pemesanan & Faktur Pajak Medis | Interdispo Store",
    seoDescription:
      "Panduan lengkap cara pemesanan alat kesehatan online dan pengajuan Faktur Pajak PPN resmi di Interdispo Store.",
    status: "published",
  },
  {
    slug: "kebijakan-pengiriman",
    title: "Kebijakan Pengiriman & Pengembalian",
    badge: "Pengiriman & Pengembalian",
    contentHtml:
      "<h2>PENGIRIMAN</h2>" +
      "<p>Seluruh pesanan online dikirim langsung dari <strong>Gudang Pusat Interdispo Store (PT Internusa Jaya Raya)</strong> di Kawasan Industri Pulogadung, Jakarta Timur sesuai standar Cara Distribusi Alat Kesehatan yang Baik (CDAKB).</p>" +
      "<h2>JADWAL PENGIRIMAN</h2>" +
      "<ul><li><strong>Pengiriman Instan (Gojek &amp; Grab — Jabodetabek):</strong> Pembayaran terkonfirmasi sebelum pukul <strong>15.00 WIB</strong> dikirim di hari yang sama (estimasi tiba ± 2 jam setelah pickup).</li>" +
      "<li><strong>Ekspedisi Reguler &amp; Cargo (JNE, SiCepat, J&amp;T, Paxel):</strong> Pembayaran terkonfirmasi sebelum pukul <strong>17.00 WIB</strong> dikirim pada hari kerja yang sama. Estimasi tiba Jabodetabek <strong>1–3 hari kerja</strong>; Luar Jabodetabek <strong>3–7 hari kerja</strong>.</li>" +
      "<li><strong>Asuransi Pengiriman Produk Medis:</strong> Opsi asuransi saat checkout (+ Rp 3.500) menjamin penggantian 100% atas kerusakan kemasan steril atau kehilangan barang selama transit kurir.</li></ul>" +
      "<h2>KETENTUAN PENGEMBALIAN, RETUR KEMASAN STERIL, &amp; REFUND</h2>" +
      "<ul><li><strong>Refund Stok Kosong / Pembatalan Disetujui:</strong> Proses pengembalian dana memerlukan waktu <strong>1–3 hari kerja</strong> (kartu kredit <strong>14–30 hari</strong> sesuai bank penerbit) tanpa biaya tambahan.</li>" +
      "<li><strong>Klaim Retur &amp; Video Unboxing:</strong> Maksimal <strong>48 jam (2 × 24 jam)</strong> setelah status diterima dan wajib menyertakan <strong>video unboxing utuh tanpa jeda</strong> sejak paket masih tersegel beserta label resi terbaca jelas.</li>" +
      "<li><strong>Kemasan Steril:</strong> Produk medis steril yang segel pabriknya sudah dibuka oleh pembeli tidak dapat dikembalikan kecuali terdapat cacat produksi resmi. Hubungi WhatsApp CS <strong>0878-3492-8999</strong> atau ajukan lewat <strong>/lacak-pesanan</strong>.</li></ul>",
    seoTitle: "Kebijakan Pengiriman & Pengembalian | Interdispo Store",
    seoDescription:
      "Informasi jadwal pengiriman instan Gojek/Grab, ekspedisi reguler/cargo, retur kemasan steril, dan refund di Interdispo Store.",
    status: "published",
  },
  {
    slug: "syarat-ketentuan",
    title: "Syarat & Ketentuan",
    badge: "Ketentuan Layanan",
    contentHtml:
      "<h2>INFORMASI MENGENAI KAMI</h2>" +
      "<p>Situs resmi <strong>Interdispo Store</strong> (interdispo.id) adalah platform perdagangan elektronik yang dimiliki dan dioperasikan oleh <strong>PT Internusa Jaya Raya</strong> (“Kami”), suatu perusahaan yang didirikan berdasarkan hukum Republik Indonesia dan beroperasi dari Gudang Pusat berstandar CDAKB di Jl. Rw. Terate II No.6, Kawasan Industri Pulogadung, Jakarta Timur 13920. Seluruh produk medis dan alat kesehatan memiliki izin edar resmi <strong>Kemenkes RI (AKD/AKL)</strong>. Pertanyaan dapat dikirim ke <strong>cs@interdispo.id</strong> atau WhatsApp <strong>0878-3492-8999</strong>.</p>" +
      "<h2>SISTEM PELAYANAN</h2>" +
      "<p>Pemesanan melalui payment gateway Interdispo Store dapat dilakukan 24 jam melalui Guest Checkout maupun akun Member. Customer Service melayani <strong>Senin – Jumat: 08.00 – 17.00 WIB | Sabtu: 08.00 – 14.00 WIB</strong> (Minggu &amp; Libur Nasional tutup). Pesanan di luar jam operasional diproses pada hari kerja berikutnya. Stok dikunci otomatis secara real-time saat checkout. Pembatalan pesanan yang sudah dibayar hanya dapat diajukan manual sebelum paket diserahkan ke kurir, sedangkan penukaran/retur diproses terpusat ke Gudang Pulogadung sesuai <strong>Kebijakan Pengiriman &amp; Pengembalian</strong> (/info/kebijakan-pengiriman).</p>" +
      "<h2>GAMBARAN DAN KONDISI PRODUK</h2>" +
      "<p>Status barang dan foto disajikan seakurat mungkin. Barang dalam kondisi baru, tersegel resmi pabrik, dan memiliki masa kedaluwarsa panjang. Perbedaan warna akibat pencahayaan/resolusi layar bukan dasar klaim. Pelanggan wajib memastikan detail, ukuran, varian, dan izin edar AKD/AKL sebelum checkout, serta menggunakan produk medis sesuai petunjuk kemasan dan/atau arahan tenaga medis profesional.</p>" +
      "<h2>HARGA</h2>" +
      "<p>Jika terdapat kesalahan harga atau informasi produk akibat kesalahan pengetikan (typo) atau perubahan dari pemasok, Interdispo Store berhak menolak atau membatalkan pesanan termasuk yang sudah dibayar (dengan pengembalian dana penuh).</p>" +
      "<h2>PENGIRIMAN</h2>" +
      "<p>Biaya kirim dihitung berdasarkan berat aktual atau volume paket. Pembayaran terkonfirmasi sebelum pukul 15.00 WIB (Instan Gojek/Grab Jabodetabek) atau 17.00 WIB (Reguler/Cargo JNE, SiCepat, J&amp;T, Paxel) dikirim di hari kerja yang sama. Risiko pengiriman beralih setelah paket diserahterimakan dalam kondisi tersegel ke kurir, kecuali memilih opsi <strong>Asuransi Pengiriman Produk Medis (+ Rp 3.500)</strong> saat checkout. Klaim kekurangan/kerusakan wajib diajukan maksimal 48 jam disertai video unboxing tanpa jeda. Nomor resi dikirim via WhatsApp/Email dan dapat dipantau di <strong>/lacak-pesanan</strong>.</p>",
    seoTitle: "Syarat & Ketentuan Belanja | Interdispo Store",
    seoDescription:
      "Syarat dan ketentuan resmi transaksi pembelian produk medis dan alat kesehatan di Interdispo Store.",
    status: "published",
  },
  {
    slug: "kebijakan-privasi",
    title: "Kebijakan Privasi (Privacy Policy)",
    badge: "Keamanan Data",
    contentHtml:
      "<p>Kebijakan Privasi ini mengatur pelindungan data pribadi pengguna situs <strong>Interdispo Store</strong> yang dikelola oleh <strong>PT Internusa Jaya Raya</strong>, selaras dengan <strong>Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)</strong>.</p>" +
      "<h2>DATA YANG KAMI KUMPULKAN</h2>" +
      "<p>Kami memproses data yang diperlukan untuk pemesanan (Guest Checkout maupun Member), penerbitan resi, titik pinpoint koordinat GPS (untuk pengiriman instan), data NPWP/email pajak (opsional B2B e-Faktur PPN), verifikasi pembayaran, dan layanan purnajual.</p>" +
      "<h2>KEAMANAN PEMBAYARAN &amp; HAK PENGGUNA</h2>" +
      "<p>Seluruh transaksi pembayaran diproses melalui payment gateway terenkripsi resmi; Interdispo Store tidak pernah menyimpan nomor kartu, PIN, maupun OTP pelanggan. Pengguna berhak mengakses, memperbarui, atau meminta penghapusan data akun melalui <strong>cs@interdispo.id</strong> atau WhatsApp <strong>0878-3492-8999</strong>.</p>",
    seoTitle: "Kebijakan Privasi Pelanggan | Interdispo Store",
    seoDescription:
      "Kebijakan perlindungan data pribadi sesuai UU PDP dan keamanan transaksi pelanggan Interdispo Store.",
    status: "published",
  },
]

export function cloneUnificationDefault<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

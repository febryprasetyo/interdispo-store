import type { StaticPageUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { POLICY_PAGE_CONTENT } from "./policy-page-content"

/** Alamat resmi Gudang Pusat Interdispo (dipakai di halaman Tentang & Hubungi Kami). */
export const INTERDISPO_WAREHOUSE_ADDRESS =
  "Jl. Rawagelam II No.3, RW.9, Jatinegara, Kec. Cakung, Kota Jakarta Timur, Daerah Khusus Ibukota Jakarta 13930"

const ABOUT_PAGE: StaticPageUpsertPayload = {
  slug: "tentang-interdispo",
  title: "Tentang Interdispo",
  badge: "Profil Perusahaan",
  contentHtml: [
    "<p><strong>Interdispo Store</strong> merupakan toko online resmi <strong>PT Internusa Jaya Raya</strong> yang menyediakan berbagai perlengkapan medis dan alat kesehatan dengan harga terbaik dan kualitas terjamin, untuk kebutuhan pribadi, keluarga, apotek, klinik, rumah sakit, maupun tenaga medis.</p>",
    "<h2>Produk Asli dan Bersertifikat</h2>",
    "<p>Seluruh produk didapatkan dari distributor resmi dan pemilik merek, serta memiliki izin edar resmi <strong>Kementerian Kesehatan RI (AKD/AKL)</strong>. Kualitas penyimpanan produk dikelola langsung oleh Interdispo di Gudang Pusat yang beroperasi sesuai standar <strong>Cara Distribusi Alat Kesehatan yang Baik (CDAKB)</strong>.</p>",
    "<h2>Jaminan Pengiriman</h2>",
    "<p>Interdispo memiliki gudang penyimpanan sendiri sehingga proses pengemasan, pengiriman, maupun pengembalian barang berjalan lancar. Pesanan dikirim melalui kurir instan Gojek &amp; Grab (Jabodetabek) serta ekspedisi reguler &amp; cargo JNE, SiCepat, J&amp;T, dan Paxel ke seluruh Indonesia.</p>",
    "<h2>Toko Online Resmi &amp; Marketplace</h2>",
    "<p>Selain melalui situs resmi <strong>interdispo.id</strong>, produk Interdispo juga dapat dibeli melalui toko resmi Interdispo di marketplace yang tercantum pada bagian bawah situs ini.</p>",
    "<h2>VISI</h2>",
    "<ul>",
    "<li>Menjadi toko online alat kesehatan resmi yang menjangkau seluruh wilayah Indonesia.</li>",
    "<li>Menjadi penyedia perlengkapan medis dan alat kesehatan dengan pelayanan terbaik (excellent service).</li>",
    "<li>Menjadi one stop shopping untuk seluruh kebutuhan perlengkapan medis individu maupun fasilitas kesehatan.</li>",
    "</ul>",
    "<h2>MISI</h2>",
    "<ul>",
    "<li>Melakukan pelatihan karyawan secara berkala.</li>",
    "<li>Menjaga standar penyimpanan dan distribusi alat kesehatan sesuai CDAKB.</li>",
    "<li>Memperluas jangkauan pengiriman dan kanal penjualan resmi.</li>",
    "<li>Menyediakan barang yang dibutuhkan pelanggan namun belum tersedia di katalog.</li>",
    "</ul>",
    "<h2>MOTO</h2>",
    "<ul>",
    "<li>Harga bersaing dan pasti.</li>",
    "<li>Stok lengkap dan real-time.</li>",
    "<li>Pelayanan memuaskan, termasuk pengantaran pesanan.</li>",
    "<li>Layanan purnajual.</li>",
    "<li>Dapat dipesan dari mana saja.</li>",
    "</ul>",
    "<h2>Gudang Pusat &amp; Layanan Pelanggan</h2>",
    `<p><strong>Interdispo — Jakarta</strong><br>${INTERDISPO_WAREHOUSE_ADDRESS}<br>WhatsApp: 0878-3492-8999 | Email: cs@interdispo.id</p>`,
    "<ul>",
    "<li><strong>Bantuan Pelanggan:</strong> Senin – Jumat 08.00 – 17.00 WIB | Sabtu 08.00 – 14.00 WIB.</li>",
    "<li><strong>Pembayaran Aman dan Cepat:</strong> Pembayaran dilakukan langsung melalui website via QRIS, E-Wallet, Virtual Account, atau kartu kredit/debit.</li>",
    "<li><strong>Pengiriman Cepat:</strong> Pengiriman di hari yang sama untuk pembayaran sebelum batas waktu (cutoff).</li>",
    "</ul>",
  ].join(""),
  seoTitle: "Tentang Interdispo | Interdispo Store",
  seoDescription:
    "Profil Interdispo Store oleh PT Internusa Jaya Raya: toko online resmi alat kesehatan berizin AKD/AKL Kemenkes RI.",
  status: "published",
}

const CONTACT_PAGE: StaticPageUpsertPayload = {
  slug: "hubungi-kami",
  title: "Hubungi Kami",
  badge: "Layanan Pelanggan",
  contentHtml: [
    "<h2>Informasi Kontak</h2>",
    "<ul>",
    "<li><strong>WhatsApp:</strong> 0878-3492-8999</li>",
    "<li><strong>Email:</strong> cs@interdispo.id</li>",
    "<li><strong>Jam Operasional:</strong> Senin – Jumat 08.00 – 17.00 WIB | Sabtu 08.00 – 14.00 WIB | Minggu &amp; Hari Libur Nasional Tutup</li>",
    "</ul>",
    "<p>Atau kunjungi Gudang Pusat Interdispo pada jam operasional.</p>",
    "<h2>Lokasi Toko</h2>",
    `<p><strong>Gudang Pusat Interdispo — Jakarta</strong><br>${INTERDISPO_WAREHOUSE_ADDRESS}<br>HP/WA: 0878-3492-8999</p>`,
  ].join(""),
  seoTitle: "Hubungi Kami | Interdispo Store",
  seoDescription:
    "Kontak resmi Interdispo Store: WhatsApp CS, email cs@interdispo.id, jam operasional, dan alamat Gudang Pusat.",
  status: "published",
}

/** Default `/info/[slug]` pages seeded into `interdispo_static_pages` (`ON CONFLICT DO NOTHING`). */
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
  POLICY_PAGE_CONTENT["kebijakan-pengiriman"],
  POLICY_PAGE_CONTENT["syarat-ketentuan"],
  POLICY_PAGE_CONTENT["kebijakan-privasi"],
  ABOUT_PAGE,
  CONTACT_PAGE,
]

import type { StaticPageUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }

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
  {
    slug: "tentang-interdispo",
    title: "Tentang Interdispo Store",
    badge: "Profil Perusahaan",
    contentHtml:
      "<p><strong>Interdispo Store</strong> (interdispo.id) adalah toko online resmi perlengkapan medis dan alat kesehatan yang dimiliki dan dioperasikan oleh <strong>PT Internusa Jaya Raya</strong>, perusahaan yang didirikan berdasarkan hukum Republik Indonesia.</p>" +
      "<h2>GUDANG PUSAT BERSTANDAR CDAKB</h2>" +
      "<p>Seluruh pesanan disiapkan dan dikirim langsung dari Gudang Pusat Interdispo di Jl. Rw. Terate II No.6, Kawasan Industri Pulogadung, Jakarta Timur 13920 yang beroperasi sesuai standar <strong>Cara Distribusi Alat Kesehatan yang Baik (CDAKB)</strong>, termasuk pemeriksaan keutuhan segel steril dan tanggal kedaluwarsa sebelum pengemasan.</p>" +
      "<h2>PRODUK RESMI BERIZIN EDAR</h2>" +
      "<p>Setiap produk medis dan alat kesehatan yang kami jual memiliki izin edar resmi <strong>Kementerian Kesehatan RI (AKD/AKL)</strong>, dalam kondisi baru dan tersegel pabrik, dengan stok yang diperbarui secara real-time.</p>" +
      "<h2>MELAYANI INDIVIDU &amp; FASILITAS KESEHATAN</h2>" +
      "<ul><li>Belanja cepat tanpa login melalui <strong>Guest Checkout</strong> atau dengan akun Member.</li>" +
      "<li>Pengadaan B2B untuk klinik, apotek, rumah sakit, dan perusahaan, lengkap dengan penerbitan <strong>e-Faktur PPN</strong>.</li>" +
      "<li>Pengiriman instan Gojek/Grab (Jabodetabek) serta ekspedisi reguler &amp; cargo JNE, SiCepat, J&amp;T, dan Paxel ke seluruh Indonesia.</li></ul>",
    seoTitle: "Tentang Interdispo Store | PT Internusa Jaya Raya",
    seoDescription:
      "Profil Interdispo Store oleh PT Internusa Jaya Raya: toko resmi alat kesehatan berizin AKD/AKL Kemenkes RI dari Gudang Pusat berstandar CDAKB.",
    status: "published",
  },
  {
    slug: "hubungi-kami",
    title: "Hubungi Kami",
    badge: "Layanan Pelanggan",
    contentHtml:
      "<p>Tim Customer Service Interdispo Store siap membantu pertanyaan seputar produk, pesanan, pengiriman, klaim retur, maupun permintaan e-Faktur PPN.</p>" +
      "<h2>KONTAK RESMI</h2>" +
      "<ul><li><strong>WhatsApp CS:</strong> 0878-3492-8999</li>" +
      "<li><strong>Email:</strong> cs@interdispo.id</li></ul>" +
      "<h2>JAM OPERASIONAL</h2>" +
      "<ul><li><strong>Senin – Jumat:</strong> 08.00 – 17.00 WIB</li>" +
      "<li><strong>Sabtu:</strong> 08.00 – 14.00 WIB</li>" +
      "<li><strong>Minggu &amp; Hari Libur Nasional:</strong> Tutup</li></ul>" +
      "<p>Pesan yang masuk di luar jam operasional akan dibalas pada hari kerja berikutnya.</p>" +
      "<h2>ALAMAT GUDANG PUSAT</h2>" +
      "<p><strong>PT Internusa Jaya Raya — Interdispo Store</strong><br>Jl. Rw. Terate II No.6, Kawasan Industri Pulogadung, RW.9, Jatinegara, Kec. Cakung, Kota Jakarta Timur, DKI Jakarta 13920</p>" +
      "<h2>KLAIM PESANAN</h2>" +
      "<p>Untuk klaim barang rusak, kurang, atau salah kirim, sertakan Nomor Pesanan dan video unboxing tanpa jeda maksimal 48 jam setelah paket diterima, melalui halaman <strong>Lacak Pesanan</strong> (/lacak-pesanan) atau WhatsApp CS.</p>",
    seoTitle: "Hubungi Kami | Interdispo Store",
    seoDescription:
      "Kontak resmi Interdispo Store: WhatsApp CS, email cs@interdispo.id, jam operasional, dan alamat Gudang Pusat Pulogadung.",
    status: "published",
  },
]

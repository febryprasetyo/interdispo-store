import type { StaticPageUpsertPayload } from "@interdispo/shared-types" with { "resolution-mode": "import" }

export type PolicyPageSlug =
  | "syarat-ketentuan"
  | "pengiriman-instan-cargo"
  | "kebijakan-retur-garansi"
  | "kebijakan-privasi"

export interface PolicyPagePreset {
  slug: PolicyPageSlug
  menuLabel: string
  headerSubtitle: string
  defaultPayload: StaticPageUpsertPayload
}

export const POLICY_PAGE_PRESETS: Record<PolicyPageSlug, PolicyPagePreset> = {
  "syarat-ketentuan": {
    slug: "syarat-ketentuan",
    menuLabel: "Syarat & Ketentuan",
    headerSubtitle: "Pengaturan konten halaman /info/syarat-ketentuan di storefront.",
    defaultPayload: {
      slug: "syarat-ketentuan",
      title: "Syarat & Ketentuan",
      badge: "Ketentuan Layanan",
      status: "published",
      seoTitle: "Syarat & Ketentuan Belanja | Interdispo Store",
      seoDescription:
        "Syarat dan ketentuan resmi transaksi pembelian produk medis dan alat kesehatan di Interdispo Store.",
      contentHtml: [
        "<h2>INFORMASI MENGENAI KAMI</h2>",
        "<p>Situs resmi <strong>Interdispo Store</strong> adalah platform perdagangan elektronik yang dimiliki dan dioperasikan oleh <strong>[Nama Badan Hukum / PT Resmi]</strong> (“Kami”), suatu perusahaan yang didirikan berdasarkan hukum Republik Indonesia dan beroperasi dari Gudang Pusat berstandar Cara Distribusi Alat Kesehatan yang Baik (CDAKB) di Kawasan Industri Pulogadung, Jakarta Timur.</p>",
        "<p>Seluruh produk perlengkapan medis dan alat kesehatan yang tersedia di Interdispo Store memiliki izin edar resmi <strong>Kementerian Kesehatan RI (AKD/AKL)</strong> dan didistribusikan langsung dari gudang resmi Interdispo untuk kebutuhan individu/keluarga maupun fasilitas kesehatan (B2B). Pertanyaan mengenai Kami atau situs web Kami dapat dikirimkan melalui email ke <strong>cs@interdispo.id</strong> atau WhatsApp Layanan Pelanggan resmi di <strong>+62 811-2000-4700</strong>.</p>",
        "<h2>SISTEM PELAYANAN &amp; PEMESANAN</h2>",
        "<p>Pemesanan produk melalui situs Interdispo Store dan payment gateway resmi Kami dapat dilakukan setiap hari selama 24 jam, baik melalui <strong>Guest Checkout</strong> (tanpa perlu masuk akun) maupun menggunakan akun Member terdaftar.</p>",
        "<p><strong>Jam Operasional Customer Service:</strong> Senin – Jumat: 08.00 – 17.00 WIB | Sabtu: 08.00 – 14.00 WIB | Minggu &amp; Hari Libur Nasional: Tutup. Pesanan yang masuk di luar jam operasional akan diproses pada hari kerja berikutnya.</p>",
        "<ul>",
        "<li><strong>Ketersediaan Stok (Stok Real-Time):</strong> Sistem mengunci stok secara otomatis saat Anda melakukan checkout. Pesanan wajib dibayar sebelum batas waktu pembayaran berakhir agar kunci stok tidak dibatalkan otomatis oleh sistem.</li>",
        "<li><strong>Metode Pembayaran &amp; e-Faktur PPN:</strong> Pembayaran mendukung QRIS, Dompet Digital, Transfer Virtual Account, serta kartu Visa/Mastercard. Pelanggan B2B yang membutuhkan e-Faktur PPN dapat mengajukan melalui WhatsApp CS setelah pesanan lunas dengan melampirkan data NPWP perusahaan dan email pajak.</li>",
        "<li><strong>Pembatalan &amp; Penukaran:</strong> Pembatalan atas pesanan yang telah dibayar hanya dapat diajukan secara manual ke Customer Service sebelum pesanan diserahkan kepada pihak kurir.</li>",
        "</ul>",
        "<h2>GAMBARAN, KONDISI, DAN PENGGUNAAN PRODUK MEDIS</h2>",
        "<ul>",
        "<li>Seluruh produk dikirim dalam kondisi baru, tersegel resmi sesuai standar pabrik, dan memiliki masa kedaluwarsa yang panjang.</li>",
        "<li>Perbedaan warna produk pada foto akibat pencahayaan atau resolusi layar perangkat tidak dapat dijadikan dasar klaim.</li>",
        "<li>Pelanggan wajib memastikan kesesuaian detail, ukuran, varian, dan izin edar produk sebelum menyetujui transaksi pada halaman checkout.</li>",
        "<li><strong>Penggunaan Produk Medis:</strong> Pembeli bertanggung jawab penuh menggunakan setiap produk medis sesuai petunjuk kemasan dan/atau arahan tenaga medis profesional.</li>",
        "</ul>",
        "<h2>HARGA &amp; PROMOSI</h2>",
        "<p>Apabila terdapat kesalahan harga atau informasi produk akibat kesalahan pengetikan (typo) atau perubahan dari pemasok, Interdispo Store berhak menolak atau membatalkan pesanan terkait (termasuk yang sudah dibayar, dengan pengembalian dana penuh sesuai pembayaran yang diterima).</p>",
        "<h2>PENGIRIMAN &amp; KLAIM VIDEO UNBOXING</h2>",
        "<ul>",
        "<li><strong>Cutoff Pengiriman Hari yang Sama:</strong> Pembayaran terkonfirmasi sebelum pukul <strong>15.00 WIB</strong> (Instan Gojek/Grab Jabodetabek) atau sebelum pukul <strong>17.00 WIB</strong> (Ekspedisi Reguler/Cargo JNE, SiCepat, J&amp;T, Paxel) dikirim di hari kerja yang sama.</li>",
        "<li><strong>Asuransi Pengiriman Produk Medis:</strong> Opsi asuransi saat checkout memberikan perlindungan penggantian 100% atas kerusakan kemasan steril atau kehilangan paket selama transit kurir.</li>",
        "<li><strong>Kewajiban Video Unboxing:</strong> Segala klaim kekurangan jumlah, kesalahan varian, atau kerusakan kemasan wajib disertai video unboxing utuh tanpa jeda/edit sejak paket masih tersegel rapat dengan label pengiriman terbaca jelas.</li>",
        "</ul>",
        "<h2>REVIEW DAN KOMENTAR</h2>",
        "<p>Seluruh ulasan yang dikirimkan di situs Interdispo Store bersifat tidak rahasia. Pengguna dilarang menggunakan identitas orang lain, membuat klaim medis menyesatkan, atau menuliskan konten yang melanggar hukum, SARA, maupun pencemaran nama baik.</p>",
      ].join(""),
    },
  },
  "pengiriman-instan-cargo": {
    slug: "pengiriman-instan-cargo",
    menuLabel: "Pengiriman Instan & Cargo",
    headerSubtitle: "Pengaturan konten halaman /info/pengiriman-instan-cargo di storefront.",
    defaultPayload: {
      slug: "pengiriman-instan-cargo",
      title: "Pengiriman Instan & Cargo Luar Kota",
      badge: "Logistik & Pengiriman",
      status: "published",
      seoTitle: "Pengiriman Instan & Cargo Luar Kota | Interdispo Store",
      seoDescription:
        "Informasi jadwal pengiriman instan Gojek/Grab dan ekspedisi reguler serta cargo dari Gudang Pusat Interdispo Store.",
      contentHtml: [
        "<h2>PENGIRIMAN DARI GUDANG PUSAT CDAKB</h2>",
        "<p>Seluruh pesanan online dikirim langsung dari <strong>Gudang Pusat Interdispo Store di Kawasan Industri Pulogadung, Jakarta Timur</strong> yang beroperasi sesuai standar <strong>Cara Distribusi Alat Kesehatan yang Baik (CDAKB)</strong>.</p>",
        "<p>Pesanan yang masuk melalui proses validasi pembayaran, penarikan stok real-time, pemeriksaan kualitas (keutuhan segel steril dan tanggal kedaluwarsa), serta pengemasan aman. Pesanan standar atau volume besar/cargo membutuhkan penyiapan 1–2 hari kerja, atau dikirim pada hari yang sama bila memenuhi batas waktu konfirmasi pembayaran.</p>",
        "<h2>JADWAL PENGIRIMAN &amp; BATAS WAKTU (CUTOFF)</h2>",
        "<p>Pengiriman dilakukan setiap hari <strong>Senin – Sabtu</strong> (tidak termasuk hari Minggu dan hari libur nasional):</p>",
        "<ul>",
        "<li><strong>Pengiriman Instan (Gojek &amp; Grab — Khusus Jabodetabek):</strong> Pembayaran terkonfirmasi sebelum pukul <strong>15.00 WIB</strong> dikirim di hari yang sama (estimasi tiba ± 2 jam setelah pickup; pastikan titik pinpoint GPS akurat saat checkout).</li>",
        "<li><strong>Ekspedisi Reguler &amp; Cargo (JNE, SiCepat, J&amp;T, Paxel):</strong> Pembayaran terkonfirmasi sebelum pukul <strong>17.00 WIB</strong> dikirim di hari kerja yang sama. Pembayaran setelah pukul 17.00 WIB diproses pada hari kerja berikutnya.</li>",
        "<li><strong>Subsidi Gratis Ongkir:</strong> Berlaku untuk minimal pembelanjaan <strong>Rp 250.000</strong> sesuai ketentuan pada halaman checkout.</li>",
        "<li><strong>Asuransi Pengiriman Produk Medis:</strong> Opsi perlindungan asuransi saat checkout menjamin penggantian 100% apabila terjadi kerusakan kemasan steril atau kehilangan barang selama transit kurir.</li>",
        "</ul>",
        "<h2>PARTNER LOGISTIK RESMI</h2>",
        "<ul>",
        "<li><strong>Gojek &amp; Grab</strong> (Pengiriman Instan — Jabodetabek)</li>",
        "<li><strong>JNE</strong> (Reguler &amp; Cargo)</li>",
        "<li><strong>SiCepat</strong> (Reguler &amp; Cargo)</li>",
        "<li><strong>J&amp;T Express</strong> (Reguler)</li>",
        "<li><strong>Paxel</strong> (Same-Day / Pengiriman Terjadwal)</li>",
        "</ul>",
        "<h2>CEK STATUS PENGIRIMAN</h2>",
        "<p>Setelah pesanan dikirim, nomor resi dikirimkan via WhatsApp atau Email. Anda dapat memantau status pengiriman langsung melalui halaman <strong>Lacak Pesanan (/lacak-pesanan)</strong> tanpa perlu login menggunakan Nomor Pesanan dan Nomor WhatsApp/Email pemesan, atau melalui situs resmi masing-masing mitra logistik.</p>",
      ].join(""),
    },
  },
  "kebijakan-retur-garansi": {
    slug: "kebijakan-retur-garansi",
    menuLabel: "Kebijakan Retur & Garansi",
    headerSubtitle: "Pengaturan konten halaman /info/kebijakan-retur-garansi di storefront.",
    defaultPayload: {
      slug: "kebijakan-retur-garansi",
      title: "Kebijakan Retur Kemasan Steril & Garansi Video Unboxing",
      badge: "Garansi & Pengembalian",
      status: "published",
      seoTitle: "Kebijakan Retur, Refund & Garansi Video Unboxing | Interdispo Store",
      seoDescription:
        "Ketentuan pengembalian dana (refund), retur produk medis kemasan steril, dan garansi video unboxing di Interdispo Store.",
      contentHtml: [
        "<h2>1. PENGEMBALIAN DANA (REFUND) KARENA STOK KOSONG ATAU PEMBATALAN DISETUJUI</h2>",
        "<ul>",
        "<li>Apabila terjadi kendala stok fisik tidak tersedia (out of stock) atau pembatalan pesanan telah disetujui sebelum barang dikirim, proses pengembalian dana memerlukan waktu <strong>1–3 hari kerja</strong> terhitung sejak pengajuan disetujui (khusus pengguna kartu kredit, pemulihan limit memerlukan waktu <strong>14–30 hari</strong> sesuai kebijakan bank penerbit).</li>",
        "<li>Pelanggan tidak dikenakan biaya tambahan; pengembalian dana dilakukan sesuai total nilai pembayaran yang telah dibayarkan.</li>",
        "</ul>",
        "<h2>2. KETENTUAN RETUR &amp; PENGGANTIAN PRODUK RUSAK, KURANG, ATAU SALAH KIRIM</h2>",
        "<p>Interdispo Store menjamin seluruh produk yang dikirim dalam kondisi baru, tersegel pabrik, dan memiliki masa kedaluwarsa panjang. Pengajuan klaim retur atau penggantian barang tunduk pada syarat berikut:</p>",
        "<ul>",
        "<li><strong>Batas Waktu Klaim:</strong> Maksimal <strong>48 jam (2 × 24 jam)</strong> terhitung sejak status pengiriman tercatat diterima oleh pihak kurir.</li>",
        "<li><strong>Wajib Video Unboxing Tanpa Jeda:</strong> Pelanggan wajib menyertakan rekaman video unboxing secara utuh (tanpa terpotong/edit) mulai dari kondisi paket tersegel rapat, memperlihatkan label resi pengiriman secara terbaca, hingga proses pembukaan dan pengecekan isi paket.</li>",
        "<li><strong>Kebijakan Khusus Kemasan Steril:</strong> Demi menjaga standar higienitas dan keamanan alat kesehatan, <strong>produk medis steril yang segel pabriknya sudah dibuka oleh pembeli tidak dapat dikembalikan atau ditukar</strong>, kecuali ditemukan cacat produksi resmi dari pabrik.</li>",
        "<li><strong>Prosedur Pengajuan:</strong> Ajukan klaim melalui halaman <strong>Lacak Pesanan (/lacak-pesanan)</strong> atau hubungi WhatsApp Customer Service resmi di <strong>+62 811-2000-4700</strong> dengan menyertakan Nomor Pesanan dan bukti video unboxing.</li>",
        "</ul>",
      ].join(""),
    },
  },
  "kebijakan-privasi": {
    slug: "kebijakan-privasi",
    menuLabel: "Kebijakan Privasi",
    headerSubtitle: "Pengaturan konten halaman /info/kebijakan-privasi di storefront.",
    defaultPayload: {
      slug: "kebijakan-privasi",
      title: "Kebijakan Privasi (Privacy Policy)",
      badge: "Keamanan Data",
      status: "published",
      seoTitle: "Kebijakan Privasi Pelanggan | Interdispo Store",
      seoDescription:
        "Kebijakan perlindungan data pribadi dan keamanan transaksi pelanggan Interdispo Store.",
      contentHtml: [
        "<p>Kebijakan Privasi ini mengatur dan melindungi pengumpulan, penggunaan, penyimpanan, serta perlindungan data dan informasi pribadi pengguna situs resmi <strong>Interdispo Store</strong> yang dikelola oleh <strong>[Nama Badan Hukum / PT Resmi]</strong>, selaras dengan ketentuan pelindungan data pribadi yang berlaku di Republik Indonesia.</p>",
        "<h2>PENDAFTARAN &amp; PENGUMPULAN DATA</h2>",
        "<p>Pengunjung dapat menelusuri katalog dan melakukan pemesanan cepat tanpa login (<strong>Guest Checkout</strong>) maupun mendaftar akun Member untuk mengakses riwayat transaksi, buku alamat, dan poin keanggotaan. Untuk pemrosesan pesanan, penerbitan resi, dan layanan purnajual, Kami mengumpulkan data berikut:</p>",
        "<ol>",
        "<li><strong>Nama Lengkap</strong> (Pemesan / Penerima)</li>",
        "<li><strong>Alamat Email</strong> (invoice, tautan pembayaran, dan notifikasi pesanan)</li>",
        "<li><strong>Nomor Telepon / WhatsApp Aktif</strong> (konfirmasi pesanan, pengiriman resi, dan CS)</li>",
        "<li><strong>Alamat Pengiriman Lengkap</strong> (termasuk titik pinpoint koordinat GPS apabila dipilih untuk pengiriman instan)</li>",
        "<li><strong>Data Pajak Perusahaan (Opsional B2B):</strong> NPWP dan email pajak untuk penerbitan e-Faktur PPN</li>",
        "</ol>",
        "<h2>KEAMANAN PEMBAYARAN &amp; TRANSAKSI</h2>",
        "<p>Seluruh transaksi pembayaran elektronik (QRIS, E-Wallet, Virtual Account, maupun Kartu Kredit/Debit) diproses melalui payment gateway resmi yang terenkripsi. Interdispo Store <strong>tidak pernah menyimpan nomor kartu pembayaran, PIN, OTP, maupun kredensial perbankan</strong> pelanggan secara langsung di server situs Kami.</p>",
        "<h2>KEBIJAKAN PERLINDUNGAN &amp; PENGGUNAAN DATA</h2>",
        "<ol>",
        "<li>Kami melindungi seluruh data pribadi dan informasi transaksi yang diberikan Pengguna saat pendaftaran akun, Guest Checkout, pelacakan pesanan, maupun penggunaan layanan situs Interdispo Store.</li>",
        "<li>Kami memfasilitasi Pengguna menyimpan profil, alamat pengiriman, dan riwayat pesanan untuk mempermudah pemesanan ulang produk medis.</li>",
        "<li>Kami berhak menggunakan data Pengguna untuk verifikasi transaksi, peningkatan mutu layanan, dukungan purnajual, dan informasi promo resmi Interdispo Store.</li>",
        "<li>Kami hanya membagikan data relevan kepada mitra logistik dan penyedia payment gateway sebatas kebutuhan pengiriman dan pembayaran, serta hanya mengungkapkannya kepada pihak berwenang apabila diwajibkan oleh hukum atau perintah resmi pengadilan.</li>",
        "<li>Pengguna dapat berhenti berlangganan (unsubscribe) informasi promo atau mengajukan pembaruan/penghapusan data akun melalui <strong>cs@interdispo.id</strong> atau WhatsApp <strong>+62 811-2000-4700</strong>.</li>",
        "</ol>",
        "<h2>GANTI RUGI &amp; TANGGUNG JAWAB KEAMANAN AKUN</h2>",
        "<p>Pengguna bertanggung jawab menjaga kerahasiaan kata sandi akun masing-masing dan membebaskan Interdispo Store beserta <strong>[Nama Badan Hukum / PT Resmi]</strong> dari tuntutan pihak ketiga akibat kelalaian Pengguna dalam menjaga kerahasiaan akun atau pelanggaran terhadap Kebijakan Privasi ini.</p>",
      ].join(""),
    },
  },
}

/**
 * @fileoverview Halaman Lokasi Toko Resmi & Gudang Pusat Interdispo (`/lokasi-toko`).
 *
 * Server Component Next.js App Router yang menyajikan informasi resmi lokasi
 * fulfillment, jadwal pengiriman hari yang sama (Same-Day), jam operasional
 * layanan pelanggan, kontak WhatsApp/Email resmi, dan 4 pilar jaminan keaslian
 * produk medis berizin edar Kemenkes RI.
 *
 * Struktur Layout (Flat Clinical Design System):
 * 1. Seksi Header Halaman — Latar `#EEF5FC` dengan badge Official Store & ringkasan.
 * 2. Seksi Grid 2 Kolom (12-col):
 *    - Kolom Kiri (7 col): Kartu Gudang Pusat & Jadwal Pengiriman + CTA navigasi.
 *    - Kolom Kanan (5 col): Kartu Jam Operasional, Kontak Resmi & CTA WhatsApp.
 * 3. Seksi Jaminan Keaslian Produk Kemenkes RI — Grid responsif 4 pilar kepercayaan.
 */

import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Truck,
  Video,
} from "lucide-react"

/**
 * Metadata SEO statis untuk route `/lokasi-toko`.
 * Menetapkan judul tab browser dan deskripsi meta untuk mesin pencari.
 */
export const metadata: Metadata = {
  title: "Lokasi Toko Resmi & Gudang Pusat | Interdispo Store",
  description:
    "Informasi Gudang Pusat Interdispo, jam operasional layanan pelanggan, jaminan keaslian produk medis izin edar Kemenkes RI, dan kontak WhatsApp resmi.",
}

/**
 * Daftar 4 pilar jaminan kualitas & kepatuhan regulasi produk Interdispo.
 * Dirender pada Seksi 3 (`Jaminan Keaslian Produk Kemenkes RI`) sebagai grid 4 kartu.
 *
 * Properti item:
 * - `title`: Judul singkat pilar jaminan.
 * - `description`: Penjelasan standar operasional / regulasi untuk pelanggan.
 * - `Icon`: Komponen ikon vektor Lucide yang ditampilkan di kotak aksen `#EEF5FC`.
 */
const TRUST_GUARANTEES = [
  {
    title: "100% Resmi AKD / AKL Kemenkes RI",
    description:
      "Setiap produk medis Interdispo memiliki Nomor Izin Edar resmi yang terverifikasi dan tercetak jelas pada kemasan.",
    Icon: ShieldCheck,
  },
  {
    title: "Gudang Standar Penyimpanan Medis",
    description:
      "Stok disimpan pada ruangan terkontrol suhu & kelembapan sesuai standar Cara Distribusi Alat Kesehatan yang Baik (CDAKB).",
    Icon: Building2,
  },
  {
    title: "Batch Terbaru & Expired Panjang",
    description:
      "Perputaran stok tinggi memastikan produk steril yang Anda terima selalu memiliki masa kedaluwarsa panjang.",
    Icon: CheckCircle2,
  },
  {
    title: "Garansi Penggantian Video Unboxing",
    description:
      "Perlindungan penuh atas kerusakan pengiriman atau ketidaksesuaian item dengan bukti video unboxing tanpa jeda.",
    Icon: Video,
  },
]

/**
 * Komponen utama halaman `/lokasi-toko`.
 * Menggunakan palet klinis Interdispo (`#01244D` Deep Navy, `#014EA2` Primary Blue,
 * `#048987` Clinical Teal, `#F8FAFC` Canvas) tanpa gradien sesuai standar storefront.
 */
export default function LokasiTokoPage() {
  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      {/* =====================================================================
          SEKSI 1: Header Halaman (Flat Soft Clinical Blue #EEF5FC)
          Menampilkan badge resmi, judul halaman (H1), dan ringkasan komitmen
          pengiriman langsung dari Gudang Pusat Interdispo.
         ===================================================================== */}
      <section className="bg-[#EEF5FC] border-b border-slate-200">
        <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="max-w-3xl">
            {/* Badge Status Toko Resmi */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#014EA2] mb-3">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              Official Store Interdispo Indonesia
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#01244D] tracking-tight">
              Lokasi Toko Resmi & Gudang Pusat Interdispo
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              Seluruh pesanan online dikirim langsung dari Gudang Pusat resmi
              Interdispo untuk menjamin keaslian produk medis, sterilitas
              kemasan, dan kecepatan pengiriman ke seluruh Indonesia.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* ===================================================================
            SEKSI 2: Grid 2 Kolom Informasi Utama (12-Column Responsive Grid)
            - Kiri (7 kolom): Komponen Gudang Pusat Card
            - Kanan (5 kolom): Komponen Customer Service & Operating Hours Card
           =================================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* -----------------------------------------------------------------
              KOMPONEN 2A: Gudang Pusat Card (lg:col-span-7)
              Berisi identitas gudang pengiriman resmi, alamat fisik Pulogadung,
              jadwal cut-off pengiriman Same-Day, dan tombol CTA ke Katalog/Lacak.
             ----------------------------------------------------------------- */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            {/* Header Kartu Gudang: Ikon Building2 + Judul & Tagline Standar Klinis */}
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#EEF5FC] text-[#014EA2] flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#01244D]">
                  Gudang Pusat & Fulfillment Interdispo
                </h2>
                <p className="text-xs font-semibold text-[#048987] mt-0.5">
                  Pengiriman Langsung Standar Klinis
                </p>
              </div>
            </div>

            {/* Panel Detail Alamat & Jadwal Pengiriman (bg-[#F8FAFC]) */}
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3 text-sm">
              {/* Sub-blok 1: Alamat Fisik Gudang Pusat (Pulogadung, Jakarta Timur) */}
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="w-4 h-4 text-[#014EA2] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-[#01244D]">
                    Interdispo — Jakarta
                  </p>
                  <p className="text-slate-600 mt-0.5 leading-relaxed">
                    Jl. Rw. Terate II No.6 Kw. Industri Pulogadung, RW.9, Jatinegara, Kec. Cakung, Kota Jakarta Timur, Daerah Khusus Ibukota Jakarta 13920
                  </p>
                </div>
              </div>

              {/* Sub-blok 2: Jadwal Pengiriman Hari yang Sama (Cut-off Kurir Instan & Reguler) */}
              <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200">
                <Truck
                  className="w-4 h-4 text-[#048987] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-[#01244D]">
                    Jadwal Pengiriman Hari yang Sama (Same-Day)
                  </p>
                  <ul className="text-slate-600 mt-1 space-y-1 text-xs sm:text-sm">
                    <li>
                      • <strong>Gojek / Grab Instant (Jabodetabek):</strong>{" "}
                      Pembayaran diterima sebelum{" "}
                      <span className="font-mono tabular-nums font-semibold text-[#01244D]">
                        15:00 WIB
                      </span>{" "}
                      dikirim di hari yang sama.
                    </li>
                    <li>
                      • <strong>JNE, SiCepat, J&amp;T &amp; Paxel :</strong>{" "}
                      Pembayaran diterima sebelum{" "}
                      <span className="font-mono tabular-nums font-semibold text-[#01244D]">
                        17:00 WIB
                      </span>{" "}
                      dikirim di hari yang sama.
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Baris Tombol CTA Navigasi (target sentuh minimal 44px) */}
            <div className="flex flex-wrap items-center gap-3">
              {/* CTA Primer: Arahkan ke halaman Katalog Produk */}
              <Link
                href="/katalog"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#014EA2] text-white text-sm font-bold hover:bg-[#01244D] transition-colors"
              >
                <span>Belanja di Katalog Produk</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              {/* CTA Sekunder: Arahkan ke halaman Pelacakan Pesanan Mandiri */}
              <Link
                href="/lacak-pesanan"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-bold text-[#01244D] hover:bg-slate-50 transition-colors"
              >
                <span>Lacak Pesanan Saya</span>
              </Link>
            </div>
          </div>

          {/* -----------------------------------------------------------------
              KOMPONEN 2B: Customer Service & Operating Hours Card (lg:col-span-5)
              Menampilkan jam layanan CS, daftar kontak resmi (WhatsApp & Email),
              serta tombol langsung membuka chat WhatsApp CS Interdispo.
             ----------------------------------------------------------------- */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              {/* Header Kartu Layanan Pelanggan */}
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#01244D]">
                    Jam Operasional & Layanan Pelanggan
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Konsultasi produk P3K, homecare, & status pesanan
                  </p>
                </div>
              </div>

              {/* Tabel Jadwal Operasional Mingguan (Tabular Mono Jam WIB) */}
              <div className="border border-slate-200 rounded-xl overflow-hidden text-sm">
                <div className="flex items-center justify-between px-4 py-3 bg-[#F8FAFC] border-b border-slate-200">
                  <span className="font-semibold text-slate-700">
                    Senin – Jumat
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[#01244D]">
                    08:00 – 17:00 WIB
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200">
                  <span className="font-semibold text-slate-700">
                    Sabtu
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[#01244D]">
                    08:00 – 14:00 WIB
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50">
                  <span className="font-semibold text-slate-500">
                    Minggu &amp; Hari Libur
                  </span>
                  <span className="font-semibold text-[#DD0E1A]">
                    Tutup
                  </span>
                </div>
              </div>

              {/* Daftar Saluran Kontak Resmi (WhatsApp & Email) */}
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center gap-2.5 text-slate-700">
                  <Phone
                    className="w-4 h-4 text-[#014EA2] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    WhatsApp CS Resmi:{" "}
                    <strong className="font-mono tabular-nums text-[#01244D]">
                      +62 811-2000-4700
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-700">
                  <Mail
                    className="w-4 h-4 text-[#014EA2] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Email Layanan:{" "}
                    <strong className="text-[#01244D]">cs@interdispo.id</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Tombol CTA WhatsApp Langsung (tab baru + rel noopener noreferrer) */}
            <a
              href="https://wa.me/6281120004700?text=Halo%20Interdispo%2C%20saya%20ingin%20bertanya%20tentang%20produk%20medis%20resmi."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#16A34A] text-white text-sm font-bold hover:bg-[#15803D] transition-colors"
            >
              <MessageCircle className="w-5 h-5" aria-hidden="true" />
              <span>Hubungi WhatsApp Resmi Interdispo</span>
            </a>
          </div>
        </section>

        {/* ===================================================================
            SEKSI 3: Jaminan Keaslian Produk Kemenkes RI
            Merender 4 kartu dari konstanta `TRUST_GUARANTEES` dalam grid
            responsif (1 kolom mobile, 2 kolom tablet, 4 kolom desktop).
           =================================================================== */}
        <section aria-labelledby="guarantees-heading">
          {/* Header Seksi dengan ID yang ditautkan ke aria-labelledby */}
          <div className="mb-5">
            <h2
              id="guarantees-heading"
              className="text-xl font-bold text-[#01244D]"
            >
              Jaminan Keaslian Produk Kemenkes RI
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Standar mutu yang selalu kami jaga di setiap pengiriman produk
              medis Interdispo.
            </p>
          </div>

          {/* Grid Kartu 4 Pilar Kepercayaan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TRUST_GUARANTEES.map(({ title, description, Icon }) => (
              <div
                key={title}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EEF5FC] text-[#014EA2] flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold text-[#01244D]">{title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

import Link from "next/link"

/**
 * Desktop sub-navigation bar for quick catalog curation and service links.
 */
export function DesktopNavBar() {
  return (
    <nav
      aria-label="Navigasi Utama Toko"
      className="hidden md:block bg-[#014EA2] text-white text-xs border-t border-[#01356e]"
    >
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-5 font-semibold whitespace-nowrap">
          <Link href="/katalog" className="hover:text-white/80 transition-colors">
            Semua Katalog
          </Link>
          <Link
            href="/katalog?sort=popular"
            className="hover:text-white/80 transition-colors"
          >
            Produk Terlaris
          </Link>
          <Link
            href="/katalog?sort=discount"
            className="hover:text-white/80 transition-colors"
          >
            Promo Spesial
          </Link>
          <Link
            href="/katalog?sort=popular"
            className="hover:text-white/80 transition-colors"
          >
            Produk Terbaru
          </Link>
        </div>

        <div className="flex items-center gap-5 font-medium whitespace-nowrap text-slate-200">
          <Link href="/lokasi-toko" className="hover:text-white transition-colors">
            Lokasi Gudang
          </Link>
          <Link href="/lacak-pesanan" className="hover:text-white transition-colors">
            Lacak Pesanan
          </Link>
          <a href="#edukasi-kesehatan" className="hover:text-white transition-colors">
            Edukasi
          </a>
          <a
            href="https://wa.me/6281120004700?text=Halo%20Interdispo%2C%20saya%20ingin%20bertanya%20tentang%20produk%20medis."
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors font-semibold"
          >
            Hubungi Kami
          </a>
        </div>
      </div>
    </nav>
  )
}

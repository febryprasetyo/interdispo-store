/** Penanda lingkungan Sandbox: semua order & pembayaran di sini adalah data uji. */
export function SandboxBanner() {
  return (
    <div
      role="status"
      className="bg-amber-100 border-b border-amber-400 text-amber-900 text-xs font-semibold text-center px-4 py-1.5"
    >
      SANDBOX — toko uji coba. Pesanan &amp; pembayaran di sini tidak diproses sungguhan.
    </div>
  )
}

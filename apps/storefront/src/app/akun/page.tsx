import type { Metadata } from "next"
import { AccountClient } from "@/components/account/AccountClient"

export const metadata: Metadata = {
  title: "Akun Saya — Interdispo Store",
  description: "Kelola profil, riwayat pesanan produk medis, buku alamat pengiriman, dan poin loyalitas Anda di Interdispo Store.",
}

export default function AccountPage() {
  return <AccountClient />
}

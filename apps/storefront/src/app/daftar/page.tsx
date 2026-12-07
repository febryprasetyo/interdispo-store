"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import {
  ShieldCheck,
  User,
  Mail,
  Phone,
  Lock,
  ArrowRight,
  Gift,
  Truck,
  Sparkles,
} from "lucide-react"

export default function RegisterPage() {
  const router = useRouter()
  const { register, isAuthenticated } = useAuth()

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [acceptTerms, setAcceptTerms] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  React.useEffect(() => {
    if (isAuthenticated) {
      router.push("/akun")
    }
  }, [isAuthenticated, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.")
      return
    }

    if (!acceptTerms) {
      setError("Setujui syarat dan ketentuan untuk melanjutkan.")
      return
    }

    setSubmitting(true)
    const res = await register({
      name,
      email,
      phone,
      password,
    })
    setSubmitting(false)

    if (res.success) {
      router.push("/akun")
    } else {
      setError(res.error || "Pendaftaran gagal. Periksa data Anda.")
    }
  }

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-140px)] py-8 sm:py-14 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-[1100px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E2E8F0] rounded-2xl shadow-xl overflow-hidden">
        {/* Left Side: Brand Value Proposition & Benefits */}
        <div className="lg:col-span-5 bg-[#01244D] text-white p-7 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#048987] text-white text-[11px] font-bold tracking-wide uppercase mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Keanggotaan Eksklusif</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Daftar Akun Interdispo
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-3 leading-relaxed">
              Belanja perlengkapan medis resmi langsung dari distributornya, dengan harga terbaik.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-[#048987] shrink-0">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Bonus 100 Poin Member Baru</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Poin langsung masuk dan bisa dipakai untuk potongan belanja berikutnya.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-[#048987] shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">100% Produk Steril &amp; AKD/AKL</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Seluruh produk terdaftar resmi di Kemenkes RI dengan nomor izin edar tertera.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-[#048987] shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Lacak &amp; Kirim Cepat</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Lacak paket dan simpan beberapa alamat pengiriman.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 text-xs text-slate-400">
            Pusat Bantuan &amp; WhatsApp Support:{" "}
            <span className="font-mono text-white font-bold">0878-3492-8999</span>
          </div>
        </div>

        {/* Right Side: Clean Clinical Registration Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-[#01244D]">
              Buat Akun Baru
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Isi data di bawah untuk membuat akun.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-bold text-[#0F172A] mb-1.5"
              >
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Nomor WhatsApp Aktif
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    id="reg-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    id="reg-confirm-password"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-[#014EA2] focus:ring-[#014EA2]"
                />
                <span>
                  Saya menyetujui{" "}
                  <Link
                    href="/info/syarat-ketentuan"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-[#014EA2] hover:underline"
                  >
                    Ketentuan Layanan
                  </Link>{" "}
                  &amp;{" "}
                  <Link
                    href="/info/kebijakan-privasi"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="font-semibold text-[#014EA2] hover:underline"
                  >
                    Kebijakan Privasi
                  </Link>{" "}
                  Interdispo Store.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-xl bg-[#014EA2] hover:bg-[#01244D] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              <span>{submitting ? "Mendaftarkan Akun..." : "Daftar Akun Sekarang"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-4 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-600">
                Sudah memiliki akun?{" "}
                <Link
                  href="/masuk"
                  className="text-[#014EA2] font-bold hover:underline"
                >
                  Masuk ke Akun
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

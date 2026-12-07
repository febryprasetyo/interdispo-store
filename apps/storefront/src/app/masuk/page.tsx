"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { Lock, User, ArrowRight, ShieldCheck } from "lucide-react"
import { useStoreName } from "@/context/StoreSettingsContext"

export default function LoginPage() {
  const router = useRouter()
  const { login, isAuthenticated } = useAuth()
  const storeName = useStoreName()
  const [identity, setIdentity] = useState("")
  const [password, setPassword] = useState("")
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
    setSubmitting(true)
    const res = await login(identity, password)
    setSubmitting(false)
    if (res.success) {
      router.push("/akun")
    } else {
      setError(res.error || "Gagal masuk. Periksa email/WhatsApp dan kata sandi Anda.")
    }
  }

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#F8FAFC] py-12 px-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-[#01244D] text-white px-6 py-6 text-center">
          <h1 className="text-xl font-bold">Masuk ke Akun {storeName}</h1>
          <p className="text-xs text-slate-300 mt-1">
            Akses pesanan, riwayat belanja, dan alamat tersimpan
          </p>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="page-login-identity"
              className="block text-xs font-bold text-[#0F172A] mb-1.5"
            >
              Alamat Email
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                id="page-login-identity"
                type="email"
                required
                value={identity}
                onChange={(e) => setIdentity(e.target.value)}
                placeholder="nama@email.com"
                className="w-full min-h-[44px] pl-9 pr-3.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="page-login-password"
                className="block text-xs font-bold text-[#0F172A]"
              >
                Kata Sandi
              </label>
              <span className="text-[11px] text-[#014EA2] hover:underline cursor-pointer">
                Lupa kata sandi?
              </span>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                id="page-login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full min-h-[44px] pl-9 pr-3.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Memproses..." : "Masuk ke Akun"}
          </button>

          <div className="pt-3 border-t border-slate-100 text-center space-y-2">
            <p className="text-xs text-slate-600">
              Belum punya akun?{" "}
              <Link
                href="/daftar"
                className="text-[#014EA2] font-bold hover:underline"
              >
                Daftar Sekarang
              </Link>
            </p>
            <p className="text-[11px] text-slate-400">
              Atau tetap belanja cepat tanpa login (Guest Checkout).
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}

"use client"

import React, { Suspense, useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/context/AuthContext"
import { CheckCircle2, Eye, EyeOff, Lock, User } from "lucide-react"
import { useStoreName } from "@/context/StoreSettingsContext"

function sanitizeRedirectPath(raw: string | null, fallback = "/akun"): string {
  if (!raw) return fallback
  const trimmed = raw.trim()
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || /\\/.test(trimmed)) {
    return fallback
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return fallback
  }
  return trimmed
}

function LoginFormContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { login, isAuthenticated } = useAuth()
  const storeName = useStoreName()

  const rawRedirect = searchParams.get("redirect")
  const redirectTarget = sanitizeRedirectPath(rawRedirect, "/akun")
  const resetSuccess = searchParams.get("reset") === "success"

  const [identity, setIdentity] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  React.useEffect(() => {
    if (isAuthenticated && !submittingRef.current) {
      router.push(redirectTarget)
    }
  }, [isAuthenticated, redirectTarget, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    submittingRef.current = true
    const res = await login(identity, password)
    setSubmitting(false)
    if (res.success) {
      router.push(redirectTarget)
    } else {
      submittingRef.current = false
      setError(
        res.error ||
          "Gagal masuk. Periksa email/nomor WhatsApp dan kata sandi Anda."
      )
    }
  }

  const registerHref =
    rawRedirect && redirectTarget !== "/akun"
      ? `/daftar?redirect=${encodeURIComponent(redirectTarget)}`
      : "/daftar"

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#F8FAFC] py-12 px-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-[#01244D] text-white px-6 py-6 text-center">
          <h1 className="text-xl font-bold">Masuk ke Akun {storeName}</h1>
          <p className="text-xs text-slate-300 mt-1">
            Akses pesanan, riwayat belanja, dan alamat tersimpan
          </p>
        </div>

        {resetSuccess && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-[#EEF7F6] border border-[#048987]/30 text-xs text-[#01244D] font-medium flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#048987] shrink-0 mt-0.5" />
            <span>
              Kata sandi berhasil diperbarui. Silakan masuk menggunakan kata sandi baru Anda.
            </span>
          </div>
        )}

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
              Email atau Nomor WhatsApp
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                id="page-login-identity"
                type="text"
                autoComplete="username"
                required
                value={identity}
                onChange={(e) => setIdentity(e.target.value)}
                placeholder="nama@email.com atau 0812xxxxxxxx"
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
              <Link
                href="/lupa-sandi"
                className="text-[11px] font-semibold text-[#014EA2] hover:underline"
              >
                Lupa kata sandi?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                id="page-login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full min-h-[44px] pl-9 pr-11 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#014EA2] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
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
                href={registerHref}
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-140px)] bg-[#F8FAFC] py-12 px-4 flex items-center justify-center">
          <div className="w-full max-w-md h-80 bg-white border border-[#E2E8F0] rounded-2xl animate-pulse" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  )
}

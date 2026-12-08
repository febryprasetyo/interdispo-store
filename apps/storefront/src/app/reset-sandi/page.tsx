"use client"

import React, { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { AlertTriangle, ArrowLeft, Eye, EyeOff, Lock } from "lucide-react"
import { useStoreName } from "@/context/StoreSettingsContext"

function ResetPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const storeName = useStoreName()
  const token = (searchParams.get("token") || "").trim()

  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!token) {
      setError("Token reset kata sandi tidak ditemukan.")
      return
    }
    if (newPassword.length < 6) {
      setError("Kata sandi baru minimal 6 karakter.")
      return
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/store/interdispo/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setError(
          data.error ||
            "Tautan reset tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru."
        )
        return
      }
      router.push("/masuk?reset=success")
    } catch {
      setError("Gagal terhubung ke server. Silakan coba lagi.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#F8FAFC] py-12 px-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-[#01244D] text-white px-6 py-6 text-center">
          <h1 className="text-xl font-bold">Atur Ulang Kata Sandi</h1>
          <p className="text-xs text-slate-300 mt-1">
            Buat kata sandi baru untuk akun {storeName} Anda
          </p>
        </div>

        <div className="p-6">
          {!token ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 space-y-1.5">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Tautan Tidak Valid</span>
                </div>
                <p>
                  Tautan reset kata sandi tidak lengkap atau sudah tidak berlaku. Silakan
                  ajukan permintaan tautan reset baru.
                </p>
              </div>
              <Link
                href="/lupa-sandi"
                className="w-full min-h-[44px] rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-sm font-bold transition-colors flex items-center justify-center"
              >
                Minta Tautan Reset Baru
              </Link>
              <div className="text-center">
                <Link
                  href="/masuk"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#014EA2] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Halaman Masuk</span>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium space-y-1">
                  <p>{error}</p>
                  <Link href="/lupa-sandi" className="inline-block underline font-bold">
                    Minta tautan reset baru
                  </Link>
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-new-password"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    id="reset-new-password"
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full min-h-[44px] pl-9 pr-11 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label={showNew ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#014EA2] cursor-pointer"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Konfirmasi Kata Sandi Baru
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    id="reset-confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="w-full min-h-[44px] pl-9 pr-11 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={
                      showConfirm
                        ? "Sembunyikan konfirmasi kata sandi"
                        : "Tampilkan konfirmasi kata sandi"
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#014EA2] cursor-pointer"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Menyimpan Kata Sandi..." : "Simpan Kata Sandi Baru"}
              </button>

              <div className="pt-3 border-t border-slate-100 text-center">
                <Link
                  href="/masuk"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#014EA2] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Halaman Masuk</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-140px)] bg-[#F8FAFC] py-12 px-4 flex items-center justify-center">
          <div className="w-full max-w-md h-80 bg-white border border-[#E2E8F0] rounded-2xl animate-pulse" />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  )
}

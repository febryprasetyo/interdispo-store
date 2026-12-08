"use client"

import React, { useState } from "react"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react"
import { useStoreName } from "@/context/StoreSettingsContext"

export default function ForgotPasswordPage() {
  const storeName = useStoreName()
  const [email, setEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const trimmed = email.trim()
    if (!trimmed || !trimmed.includes("@")) {
      setError("Mohon masukkan alamat email yang valid.")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/store/interdispo/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setError(data.error || "Gagal memproses permintaan reset kata sandi.")
      } else {
        setSubmitted(true)
      }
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
          <h1 className="text-xl font-bold">Lupa Kata Sandi</h1>
          <p className="text-xs text-slate-300 mt-1">
            Pemulihan akses akun {storeName} melalui email terdaftar
          </p>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#EEF7F6] border border-[#048987]/30 text-xs text-[#01244D] space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#048987]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Instruksi Reset Terkirim</span>
                </div>
                <p className="leading-relaxed text-slate-700">
                  Jika alamat email <span className="font-semibold">{email.trim()}</span>{" "}
                  terdaftar di sistem kami, tautan untuk mengatur ulang kata sandi telah
                  dikirim. Silakan periksa kotak masuk atau folder spam Anda (berlaku 30 menit).
                </p>
              </div>
              <Link
                href="/masuk"
                className="w-full min-h-[44px] rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-sm font-bold transition-colors flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Halaman Masuk</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}

              <p className="text-xs text-slate-600 leading-relaxed">
                Masukkan alamat email yang terhubung dengan akun Anda. Kami akan mengirimkan
                tautan aman satu kali pakai untuk membuat kata sandi baru.
              </p>

              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Alamat Email Terdaftar
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full min-h-[44px] pl-9 pr-3.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Mengirim Tautan..." : "Kirim Tautan Reset"}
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

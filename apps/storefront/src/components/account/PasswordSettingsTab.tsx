"use client"

import React, { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { useAuth } from "@/context/AuthContext"

export function PasswordSettingsTab() {
  const { changePassword } = useAuth()
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)

    if (!currentPassword) {
      setFeedback({ type: "error", text: "Isi kata sandi saat ini." })
      return
    }
    if (newPassword.length < 6) {
      setFeedback({ type: "error", text: "Kata sandi baru minimal 6 karakter." })
      return
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: "error", text: "Konfirmasi kata sandi tidak cocok." })
      return
    }

    setIsSubmitting(true)
    try {
      const res = await changePassword(currentPassword, newPassword)
      if (!res.success) {
        setFeedback({
          type: "error",
          text: res.error || "Gagal memperbarui kata sandi.",
        })
        return
      }
      setFeedback({ type: "success", text: "Kata sandi Anda berhasil diperbarui!" })
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs max-w-md">
      <h2 className="text-lg font-bold text-[#01244D] mb-1">Ubah Kata Sandi</h2>
      <p className="text-xs text-slate-500 mb-6">
        Gunakan minimal 6 karakter, kombinasi huruf dan angka.
      </p>

      {feedback && (
        <div
          className={`mb-4 p-3 rounded-lg text-xs font-semibold ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Kata Sandi Saat Ini
          </label>
          <div className="relative">
            <input
              type={showCurrent ? "text" : "password"}
              required
              disabled={isSubmitting}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Masukkan kata sandi lama"
              className="w-full min-h-[40px] pl-3 pr-10 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Kata Sandi Baru
          </label>
          <div className="relative">
            <input
              type={showNew ? "text" : "password"}
              required
              disabled={isSubmitting}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full min-h-[40px] pl-3 pr-10 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              aria-label={showNew ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Konfirmasi Kata Sandi Baru
          </label>
          <div className="relative">
            <input
              type={showConfirm ? "text" : "password"}
              required
              disabled={isSubmitting}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi baru"
              className="w-full min-h-[40px] pl-3 pr-10 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full min-h-[44px] rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? "Menyimpan..." : "Perbarui Kata Sandi"}
        </button>
      </form>
    </div>
  )
}

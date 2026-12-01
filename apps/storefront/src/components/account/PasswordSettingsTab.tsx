"use client"

import React, { useState } from "react"

export function PasswordSettingsTab() {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  )

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!currentPassword) {
      setFeedback({ type: "error", text: "Mohon isi kata sandi saat ini." })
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
    setFeedback({ type: "success", text: "Kata sandi Anda berhasil diperbarui!" })
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs max-w-md">
      <h2 className="text-lg font-bold text-[#01244D] mb-1">Ubah Kata Sandi</h2>
      <p className="text-xs text-slate-500 mb-6">
        Pastikan kata sandi baru Anda minimal 6 karakter kombinasi huruf dan angka.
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
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Masukkan kata sandi lama"
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Kata Sandi Baru
          </label>
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F172A] mb-1">
            Konfirmasi Kata Sandi Baru
          </label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi kata sandi baru"
            className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[44px] rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-xs font-bold transition-colors cursor-pointer"
        >
          Perbarui Kata Sandi
        </button>
      </form>
    </div>
  )
}

"use client"

import React, { useEffect, useState } from "react"
import type { UserProfile } from "@/context/AuthContext"

export interface ProfileSettingsTabProps {
  user: UserProfile
  onUpdateProfile: (
    data: Pick<UserProfile, "name" | "email" | "phone">
  ) => Promise<{ success: boolean; error?: string }>
}

export function ProfileSettingsTab({
  user,
  onUpdateProfile,
}: ProfileSettingsTabProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [phone, setPhone] = useState(user.phone)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    setName(user.name)
    setEmail(user.email)
    setPhone(user.phone)
  }, [user])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setIsSaving(true)
    try {
      const res = await onUpdateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
      })
      if (res.success) {
        setIsEditing(false)
      } else {
        setErrorMsg(res.error || "Gagal memperbarui profil.")
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
        <div>
          <h2 className="text-lg font-bold text-[#01244D]">Profil Saya</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola nama dan kontak akun Anda
          </p>
        </div>
        {!isEditing && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null)
              setIsEditing(true)
            }}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-[#014EA2] hover:bg-[#EEF5FC] transition-colors cursor-pointer"
          >
            Ubah Profil
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              disabled={isSaving}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Alamat Email
            </label>
            <input
              type="email"
              required
              disabled={isSaving}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Perubahan alamat email akan otomatis menyinkronkan email login akun Anda.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Nomor WhatsApp
            </label>
            <input
              type="tel"
              required
              disabled={isSaving}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none disabled:bg-slate-50"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-lg bg-[#014EA2] text-white text-xs font-bold hover:bg-[#01244D] transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                setName(user.name)
                setEmail(user.email)
                setPhone(user.phone)
                setErrorMsg(null)
                setIsEditing(false)
              }}
              className="px-5 py-2.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-xl text-xs">
          <div>
            <span className="text-slate-400 block mb-1">Nama Lengkap</span>
            <p className="font-bold text-sm text-[#01244D]">{user.name}</p>
          </div>
          <div>
            <span className="text-slate-400 block mb-1">Email Terdaftar</span>
            <p className="font-semibold text-slate-800">{user.email}</p>
          </div>
          <div>
            <span className="text-slate-400 block mb-1">Nomor WhatsApp</span>
            <p className="font-mono font-semibold text-slate-800">{user.phone}</p>
          </div>
          <div>
            <span className="text-slate-400 block mb-1">Tipe Akun</span>
            <p className="font-semibold text-[#048987]">
              Pelanggan Terdaftar
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

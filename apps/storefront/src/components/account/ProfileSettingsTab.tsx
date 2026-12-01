"use client"

import React, { useEffect, useState } from "react"
import type { UserProfile } from "@/context/AuthContext"

export interface ProfileSettingsTabProps {
  user: UserProfile
  onUpdateProfile: (data: Pick<UserProfile, "name" | "email" | "phone">) => void
}

export function ProfileSettingsTab({
  user,
  onUpdateProfile,
}: ProfileSettingsTabProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [phone, setPhone] = useState(user.phone)

  useEffect(() => {
    setName(user.name)
    setEmail(user.email)
    setPhone(user.phone)
  }, [user])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onUpdateProfile({ name, email, phone })
    setIsEditing(false)
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
        <div>
          <h2 className="text-lg font-bold text-[#01244D]">Detail Profil Akun Pribadi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola identitas dan kontak akun belanja pribadi Anda
          </p>
        </div>
        {!isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-[#014EA2] hover:bg-[#EEF5FC] transition-colors cursor-pointer"
          >
            Ubah Profil
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Alamat Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1">
              Nomor WhatsApp
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#014EA2] text-white text-xs font-bold hover:bg-[#01244D] transition-colors cursor-pointer"
            >
              Simpan Perubahan
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-5 py-2.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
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
              Pelanggan Pribadi (B2C)
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

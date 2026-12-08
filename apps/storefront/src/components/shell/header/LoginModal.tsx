"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Eye, EyeOff, Lock, User } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { ModalDialog } from "@/components/ui"

interface LoginModalProps {
  open: boolean
  onClose: () => void
}

/**
 * Customer sign-in modal built on the shared ModalDialog primitive.
 */
export function LoginModal({ open, onClose }: LoginModalProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { login } = useAuth()
  const [loginIdentity, setLoginIdentity] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authSubmitting, setAuthSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      setAuthError(null)
      setShowPassword(false)
    }
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setAuthError(null)
    setAuthSubmitting(true)
    const res = await login(loginIdentity, loginPassword)
    setAuthSubmitting(false)
    if (res.success) {
      setLoginPassword("")
      onClose()
      if (pathname !== "/checkout") {
        router.push("/akun")
      }
    } else {
      setAuthError(res.error || "Gagal masuk. Periksa data Anda.")
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Masuk ke Akun"
      subtitle="Akses riwayat pesanan, lacak paket, dan alamat tersimpan"
      headerVariant="navy"
      maxWidthClassName="max-w-md"
      bodyClassName="p-6"
    >
      {authError && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {authError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-identity"
            className="block text-xs font-bold text-[#0F172A] mb-1.5"
          >
            Email atau Nomor WhatsApp
          </label>
          <div className="relative">
            <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              id="login-identity"
              type="text"
              autoComplete="username"
              required
              value={loginIdentity}
              onChange={(e) => setLoginIdentity(e.target.value)}
              placeholder="nama@email.com atau 0812xxxxxxxx"
              className="w-full min-h-[44px] pl-9 pr-3.5 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:border-[#014EA2] focus:outline-none focus:ring-2 focus:ring-[#014EA2]/20"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-bold text-[#0F172A]"
            >
              Kata Sandi
            </label>
            <Link
              href="/lupa-sandi"
              onClick={onClose}
              className="text-[11px] font-semibold text-[#014EA2] hover:underline"
            >
              Lupa sandi?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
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
          disabled={authSubmitting}
          className="w-full min-h-[44px] rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
        >
          {authSubmitting ? "Memproses..." : "Masuk ke Akun"}
        </button>

        <div className="pt-3 border-t border-slate-100 text-center space-y-2">
          <p className="text-xs text-slate-600">
            Belum punya akun?{" "}
            <Link
              href="/daftar"
              onClick={onClose}
              className="text-[#014EA2] font-bold hover:underline"
            >
              Daftar Akun Baru &rarr;
            </Link>
          </p>
          <p className="text-[11px] text-slate-400">
            Atau belanja cepat langsung tanpa login (Guest Checkout).
          </p>
        </div>
      </form>
    </ModalDialog>
  )
}

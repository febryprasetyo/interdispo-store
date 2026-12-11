import { FormEvent, useEffect, useState } from "react"
import type { AdminActivationTokenInfo } from "@interdispo/shared-types" with { "resolution-mode": "import" }

export interface AccountActivationCardProps {
  token: string
  onBackToLogin: (email?: string) => void
}

const INPUT_CLASS =
  "w-full rounded-lg border bg-white px-3.5 py-2.5 text-[14px] outline-none transition-colors"
const INPUT_STYLE = { borderColor: "#CBD5E1", color: "#0F172A" }
const LABEL_CLASS = "mb-1.5 block text-[13px] font-semibold"

function getClientPolicyError(password: string): string | null {
  if (password.length < 10) return "Kata sandi baru minimal 10 karakter."
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Kata sandi baru wajib mengandung kombinasi huruf dan angka."
  }
  return null
}

/**
 * Activation step shown on /app/login?aktivasi=<token>: the staff member enters the temporary password
 * from Super Admin and sets a new password. Rendered inside the Interdispo login card.
 */
export function AccountActivationCard({ token, onBackToLogin }: AccountActivationCardProps) {
  const [info, setInfo] = useState<AdminActivationTokenInfo | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [tempPassword, setTempPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPasswords, setShowPasswords] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch(`/interdispo/admin-activation?token=${encodeURIComponent(token)}`, {
          credentials: "omit",
        })
        const body = (await res.json().catch(() => ({}))) as AdminActivationTokenInfo & { message?: string }
        if (cancelled) return
        if (!res.ok) {
          setLoadError(body.message || "Tautan aktivasi tidak valid.")
          return
        }
        setInfo(body)
      } catch {
        if (!cancelled) setLoadError("Gagal memeriksa tautan aktivasi. Periksa koneksi lalu muat ulang.")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const policyError = getClientPolicyError(newPassword)
    if (policyError) return setError(policyError)
    if (newPassword !== confirmPassword) return setError("Konfirmasi kata sandi baru tidak sama.")

    setSubmitting(true)
    try {
      const res = await fetch("/interdispo/admin-activation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({
          token,
          temporary_password: tempPassword.trim(),
          new_password: newPassword,
        }),
      })
      const body = (await res.json().catch(() => ({}))) as { message?: string }
      if (!res.ok) {
        setError(body.message || "Aktivasi gagal. Coba lagi.")
        return
      }
      setDone(true)
    } catch {
      setError("Aktivasi gagal karena masalah koneksi. Coba lagi.")
    } finally {
      setSubmitting(false)
    }
  }

  const isReset = info?.purpose === "reset"

  return (
    <div>
      <h2 className="text-[24px] font-bold tracking-tight" style={{ color: "#01244D" }}>
        {done ? "Akun Siap Digunakan" : isReset ? "Buat Kata Sandi Baru" : "Aktivasi Akun"}
      </h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed" style={{ color: "#64748B" }}>
        {done
          ? "Kata sandi baru tersimpan. Silakan masuk dengan email dan kata sandi baru Anda."
          : info
            ? `Akun ${info.email}. Masukkan kata sandi sementara dari Super Admin, lalu buat kata sandi baru.`
            : "Memeriksa tautan aktivasi..."}
      </p>

      {loadError ? (
        <div
          role="alert"
          className="mt-6 rounded-lg border px-3.5 py-2.5 text-[12.5px] font-medium"
          style={{ backgroundColor: "#FEF2F2", borderColor: "#FECACA", color: "#B91C1C" }}
        >
          {loadError}
        </div>
      ) : null}

      {info && !done ? (
        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label htmlFor="activation-temp" className={LABEL_CLASS} style={{ color: "#0F172A" }}>
              Kata sandi sementara
            </label>
            <input
              id="activation-temp"
              type={showPasswords ? "text" : "password"}
              autoComplete="one-time-code"
              required
              value={tempPassword}
              onChange={(e) => setTempPassword(e.target.value)}
              placeholder="Contoh: Xk7m-Rp4q-Tz9w"
              className={`${INPUT_CLASS} font-mono`}
              style={INPUT_STYLE}
            />
          </div>
          <div>
            <label htmlFor="activation-new" className={LABEL_CLASS} style={{ color: "#0F172A" }}>
              Kata sandi baru
            </label>
            <input
              id="activation-new"
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={INPUT_CLASS}
              style={INPUT_STYLE}
            />
            <p className="mt-1 text-[11.5px]" style={{ color: "#64748B" }}>
              Minimal 10 karakter, kombinasi huruf dan angka.
            </p>
          </div>
          <div>
            <label htmlFor="activation-confirm" className={LABEL_CLASS} style={{ color: "#0F172A" }}>
              Ulangi kata sandi baru
            </label>
            <input
              id="activation-confirm"
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={INPUT_CLASS}
              style={INPUT_STYLE}
            />
          </div>
          <label className="flex items-center gap-2 text-[12.5px]" style={{ color: "#475569" }}>
            <input
              type="checkbox"
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
            />
            Tampilkan kata sandi
          </label>

          {error ? (
            <div
              role="alert"
              className="rounded-lg border px-3.5 py-2.5 text-[12.5px] font-medium"
              style={{ backgroundColor: "#FEF2F2", borderColor: "#FECACA", color: "#B91C1C" }}
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg py-2.5 text-[14px] font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-65"
            style={{ backgroundColor: "#014EA2" }}
          >
            {submitting ? "Memproses..." : isReset ? "Simpan Kata Sandi Baru" : "Aktifkan Akun"}
          </button>
        </form>
      ) : null}

      <button
        type="button"
        onClick={() => onBackToLogin(done ? info?.email : undefined)}
        className={`mt-5 w-full rounded-lg py-2.5 text-[14px] font-semibold ${done ? "text-white" : ""}`}
        style={
          done
            ? { backgroundColor: "#014EA2" }
            : { color: "#014EA2", border: "1px solid #CBD5E1", backgroundColor: "#FFFFFF" }
        }
      >
        {done ? "Masuk Sekarang" : "Kembali ke halaman masuk"}
      </button>
    </div>
  )
}

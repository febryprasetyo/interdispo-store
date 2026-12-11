import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { FormEvent, useState } from "react"
import { AccountActivationCard } from "../components/login/account-activation-card"
import {
  DemoLoginPresets,
  type DemoLoginPreset,
} from "../components/login/demo-login-presets"
import {
  fetchCurrentAdminAccess,
  getDefaultLandingRoute,
} from "../lib/admin-access"
import "../lib/force-light-theme"
import "../lib/landing-redirect"
import "../lib/admin-chrome"
import "../styles/interdispo-admin.css"

/**
 * Custom Interdispo Portal Operasional login screen widget.
 * Renders a full-viewport split-screen login UI over the default Medusa login page.
 */
const InterdispoLoginWidget = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [activePresetEmail, setActivePresetEmail] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [activationToken, setActivationToken] = useState<string | null>(() =>
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("aktivasi")
  )

  const handleBackToLogin = (activatedEmail?: string) => {
    const url = new URL(window.location.href)
    url.searchParams.delete("aktivasi")
    window.history.replaceState(null, "", url.pathname + url.search + url.hash)
    setActivationToken(null)
    if (activatedEmail) setEmail(activatedEmail)
  }

  const performLogin = async (
    loginEmail: string,
    loginPassword: string,
    presetEmail?: string
  ) => {
    setErrorMessage(null)

    const trimmedEmail = loginEmail.trim()
    if (!trimmedEmail || !loginPassword) {
      setErrorMessage("Email perusahaan dan kata sandi wajib diisi.")
      return
    }

    setIsLoading(true)
    setActivePresetEmail(presetEmail ?? null)
    try {
      const sdk = (
        window as unknown as {
          __sdk?: {
            auth?: {
              login?: (
                actor: string,
                provider: string,
                payload: Record<string, string>
              ) => Promise<unknown>
            }
          }
        }
      ).__sdk

      if (sdk?.auth?.login) {
        const result = await sdk.auth.login("user", "emailpass", {
          email: trimmedEmail,
          password: loginPassword,
        })
        if (typeof result === "object" && result !== null && "location" in result) {
          const rbacMe = await fetchCurrentAdminAccess(true)
          const landing = rbacMe
            ? getDefaultLandingRoute(rbacMe.access)
            : String((result as { location: string }).location)
          window.location.replace(landing)
          return
        }
      } else {
        const authRes = await fetch("/auth/user/emailpass", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email: trimmedEmail, password: loginPassword }),
        })
        if (!authRes.ok) {
          throw new Error(
            authRes.status === 401
              ? "Email atau kata sandi tidak valid."
              : "Gagal memverifikasi akun."
          )
        }
        const authData = (await authRes.json()) as { token?: string }
        if (authData.token) {
          const sessionRes = await fetch("/auth/session", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${authData.token}`,
            },
            credentials: "include",
          })
          if (!sessionRes.ok) {
            throw new Error("Gagal masuk. Silakan coba lagi.")
          }
        }
      }

      const rbacMe = await fetchCurrentAdminAccess(true)
      window.location.replace(getDefaultLandingRoute(rbacMe?.access))
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "Email atau kata sandi tidak valid."
      if (msg.toLowerCase().includes("unauthorized") || msg.toLowerCase().includes("invalid")) {
        setErrorMessage("Email atau kata sandi tidak valid. Periksa kembali kredensial Anda.")
      } else {
        setErrorMessage(msg)
      }
    } finally {
      setIsLoading(false)
      setActivePresetEmail(null)
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    await performLogin(email, password)
  }

  const handleSelectDemoPreset = (preset: DemoLoginPreset) => {
    if (isLoading) return
    setEmail(preset.email)
    setPassword(preset.password)
    void performLogin(preset.email, preset.password, preset.email)
  }

  return (
    <div
      data-interdispo-login-screen="true"
      className="fixed inset-0 z-50 flex min-h-dvh w-dvw overflow-y-auto antialiased"
      style={{
        backgroundColor: "#F8FAFC",
        fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Left Panel — Enterprise Deep Navy Brand & Warehouse Context */}
      <section
        className="hidden lg:flex lg:w-[40%] xl:w-[38%] shrink-0 flex-col justify-between p-10 text-white"
        style={{ backgroundColor: "#01244D" }}
      >
        {/* Top Brand Block */}
        <div>
          <span
            className="inline-block rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-white"
            style={{
              backgroundColor: "#048987",
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
            }}
          >
            PORTAL INTERNAL • OPERASIONAL PRODUK MEDIS
          </span>

          <h1 className="mt-6 text-[32px] font-extrabold leading-tight tracking-tight text-white">
            INTERDISPO
            <br />
            Portal Operasional
          </h1>

          <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed" style={{ color: "#CBD5E1" }}>
            Sistem internal untuk pengelolaan pesanan, persediaan, dan pengiriman produk medis.
          </p>
        </div>

        {/* Center Isometric Warehouse Illustration (Flat Clinical Vector SVG) */}
        <div className="my-6 flex items-center justify-center">
          <svg
            viewBox="0 0 360 260"
            className="w-full max-w-[320px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Ilustrasi rak gudang produk medis Interdispo"
          >
            {/* Floor shadow */}
            <ellipse cx="180" cy="222" rx="145" ry="22" fill="#011936" />

            {/* Back Rack Posts */}
            <path d="M108 54V174" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
            <path d="M188 24V144" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
            <path d="M248 48V168" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />

            {/* Shelf 3 (Top) */}
            <polygon points="104,68 188,34 252,58 168,92" fill="#334155" stroke="#94A3B8" strokeWidth="1.5" />
            {/* Shelf 2 (Middle) */}
            <polygon points="104,116 188,82 252,106 168,140" fill="#334155" stroke="#94A3B8" strokeWidth="1.5" />
            {/* Shelf 1 (Bottom) */}
            <polygon points="104,166 188,132 252,156 168,190" fill="#334155" stroke="#94A3B8" strokeWidth="1.5" />

            {/* Box Top-Left */}
            <g>
              <polygon points="138,44 166,32 194,43 166,55" fill="#E2E8F0" />
              <polygon points="138,44 166,55 166,77 138,66" fill="#CBD5E1" />
              <polygon points="166,55 194,43 194,65 166,77" fill="#94A3B8" />
              <rect x="145" y="55" width="12" height="5" transform="skewY(21)" fill="#014EA2" />
            </g>

            {/* Box Top-Right */}
            <g>
              <polygon points="184,30 212,18 238,28 210,40" fill="#F1F5F9" />
              <polygon points="184,30 210,40 210,61 184,51" fill="#CBD5E1" />
              <polygon points="210,40 238,28 238,49 210,61" fill="#94A3B8" />
            </g>

            {/* Box Middle-Left */}
            <g>
              <polygon points="134,94 162,82 188,92 160,104" fill="#E2E8F0" />
              <polygon points="134,94 160,104 160,126 134,116" fill="#CBD5E1" />
              <polygon points="160,104 188,92 188,114 160,126" fill="#94A3B8" />
            </g>

            {/* Box Middle-Right */}
            <g>
              <polygon points="186,78 214,66 240,76 212,88" fill="#F1F5F9" />
              <polygon points="186,78 212,88 212,109 186,99" fill="#CBD5E1" />
              <polygon points="212,88 240,76 240,97 212,109" fill="#94A3B8" />
              <rect x="193" y="88" width="10" height="4" transform="skewY(21)" fill="#048987" />
            </g>

            {/* Front Rack Posts */}
            <path d="M168 92V210" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M104 68V186" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M252 58V176" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />

            {/* Foreground Box 1 (Left Large) */}
            <g>
              <polygon points="128,176 168,160 206,175 166,191" fill="#F8FAFC" />
              <polygon points="128,176 166,191 166,223 128,208" fill="#CBD5E1" />
              <polygon points="166,191 206,175 206,207 166,223" fill="#94A3B8" />
              <polygon points="145,169 154,165 192,180 183,184" fill="#94A3B8" opacity="0.45" />
            </g>

            {/* Foreground Box 2 (Right) */}
            <g>
              <polygon points="196,158 232,143 266,156 230,171" fill="#F8FAFC" />
              <polygon points="196,158 230,171 230,201 196,188" fill="#CBD5E1" />
              <polygon points="230,171 266,156 266,186 230,201" fill="#94A3B8" />
              <rect x="205" y="170" width="16" height="6" transform="skewY(21)" fill="#014EA2" />
            </g>

            {/* Handheld Barcode Scanner */}
            <g transform="translate(262, 166)">
              <path d="M6 16L18 4L34 10L24 22L18 44H8L12 22L6 16Z" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
              <path d="M18 4L34 10L30 18L14 12L18 4Z" fill="#014EA2" />
              <line x1="2" y1="12" x2="10" y2="15" stroke="#05B2B0" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Bottom Security Audit Info */}
        <div className="space-y-1.5 text-[12px] leading-relaxed" style={{ color: "#CBD5E1" }}>
          <div
            className="mb-2 text-[10.5px] font-bold uppercase tracking-wider"
            style={{
              color: "#05B2B0",
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
            }}
          >
            AKSES INTERNAL INTERDISPO
          </div>
          <p>Gunakan akun perusahaan yang terdaftar.</p>
          <p>Hak akses mengikuti peran yang ditetapkan.</p>
          <p>Rekonsiliasi, refund, dan stock opname tercatat di log audit.</p>
          <p>Jaga kerahasiaan kata sandi dan akses akun Anda.</p>
        </div>
      </section>

      {/* Right Panel — Clean Enterprise Login Card */}
      <main className="flex flex-1 items-center justify-center p-6 sm:p-10" style={{ backgroundColor: "#F8FAFC" }}>
        <div
          className="w-full max-w-[440px] rounded-2xl border bg-white p-8 sm:p-10"
          style={{
            borderColor: "#E2E8F0",
            boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
          }}
        >
          {/* Compact Mobile Header (shown below lg) */}
          <div className="mb-6 flex items-center justify-between border-b pb-4 lg:hidden" style={{ borderColor: "#E2E8F0" }}>
            <span className="text-base font-extrabold tracking-tight" style={{ color: "#01244D" }}>
              INTERDISPO
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
              style={{
                backgroundColor: "#048987",
                fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              }}
            >
              PORTAL OPERASIONAL
            </span>
          </div>

          {activationToken ? (
            <AccountActivationCard token={activationToken} onBackToLogin={handleBackToLogin} />
          ) : (
          <>
          {/* Card Heading */}
          <div>
            <h2 className="text-[24px] font-bold tracking-tight" style={{ color: "#01244D" }}>
              Masuk
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed" style={{ color: "#64748B" }}>
              Selamat datang kembali. Masuk untuk melanjutkan pekerjaan Anda.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {/* Email Field */}
            <div>
              <label
                htmlFor="interdispo-login-email"
                className="mb-1.5 block text-[13px] font-semibold"
                style={{ color: "#0F172A" }}
              >
                Email perusahaan
              </label>
              <input
                id="interdispo-login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rina.ops@interdispo.id"
                className="w-full rounded-lg border bg-white px-3.5 py-2.5 text-[14px] outline-none transition-colors"
                style={{
                  borderColor: "#CBD5E1",
                  color: "#0F172A",
                }}
              />
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="interdispo-login-password"
                className="mb-1.5 block text-[13px] font-semibold"
                style={{ color: "#0F172A" }}
              >
                Kata sandi
              </label>
              <div className="relative">
                <input
                  id="interdispo-login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••••••"
                  className="w-full rounded-lg border bg-white py-2.5 pl-3.5 pr-10 text-[14px] outline-none transition-colors"
                  style={{
                    borderColor: "#CBD5E1",
                    color: "#0F172A",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" strokeLinecap="round" strokeLinejoin="round" />
                      <line x1="1" y1="1" x2="23" y2="23" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Interactive 1-Click Demo Account Login Presets */}
            <DemoLoginPresets
              isLoading={isLoading}
              activeEmail={activePresetEmail}
              onSelectPreset={handleSelectDemoPreset}
            />

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border px-3.5 py-2.5 text-[12.5px] font-medium"
                style={{
                  backgroundColor: "#FEF2F2",
                  borderColor: "#FECACA",
                  color: "#B91C1C",
                }}
              >
                {errorMessage}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-lg py-2.5 text-[14px] font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-65"
              style={{ backgroundColor: "#014EA2" }}
            >
              {isLoading ? "Memproses..." : "Masuk"}
            </button>
          </form>

          {/* Rate Limit Footnote */}
          <p
            className="mt-5 text-[11.5px]"
            style={{
              color: "#64748B",
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
            }}
          >
            Maksimal 5 percobaan masuk gagal per menit.
          </p>
          </>
          )}
        </div>
      </main>
    </div>
  )
}

export const config = defineWidgetConfig({
  zone: "login.before",
})

export default InterdispoLoginWidget

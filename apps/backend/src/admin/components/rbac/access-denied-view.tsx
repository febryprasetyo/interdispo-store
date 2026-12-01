import { ArrowLeftIcon, ShieldCheckIcon } from "../ui/admin-icons"
import { navigateAdmin } from "../../lib/admin-navigation"

export interface AccessDeniedViewProps {
  landingRoute: string
  roleBadgeLabel?: string
  requiredPermission?: string
}

/**
 * Standard 403 Access Denied screen rendered when a staff member visits a restricted route directly.
 */
export function AccessDeniedView({
  landingRoute,
  roleBadgeLabel,
  requiredPermission,
}: AccessDeniedViewProps) {
  return (
    <div className="w-full py-12 flex items-center justify-center">
      <div
        className="w-full max-w-lg rounded-xl border p-7 text-center space-y-4 shadow-sm"
        style={{
          backgroundColor: "var(--id-surface)",
          borderColor: "var(--id-border)",
          color: "var(--id-text)",
        }}
      >
        <div
          className="mx-auto w-12 h-12 rounded-xl flex items-center justify-center"
          style={{
            backgroundColor: "rgba(220, 38, 38, 0.12)",
            border: "1px solid rgba(220, 38, 38, 0.28)",
            color: "#dc2626",
          }}
        >
          <ShieldCheckIcon className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <div
            className="text-xs font-mono font-bold uppercase tracking-wider"
            style={{ color: "#dc2626" }}
          >
            403 • Akses Ditolak
          </div>
          <h1
            className="text-lg font-bold"
            style={{ color: "var(--id-heading)" }}
          >
            Anda Tidak Memiliki Izin Membuka Modul Ini
          </h1>
          <p
            className="text-sm leading-relaxed"
            style={{ color: "var(--id-text-muted)" }}
          >
            Hubungi Super Admin apabila Anda membutuhkan akses tambahan untuk
            penugasan operasional ini.
          </p>
        </div>

        {(roleBadgeLabel || requiredPermission) && (
          <div
            className="rounded-lg px-3.5 py-2.5 text-xs font-mono flex flex-wrap items-center justify-center gap-3"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text-muted)",
            }}
          >
            {roleBadgeLabel ? <span>Role: {roleBadgeLabel}</span> : null}
            {requiredPermission ? <span>Izin: {requiredPermission}</span> : null}
          </div>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigateAdmin(landingRoute)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: "var(--id-primary)" }}
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Kembali ke Halaman Utama Saya
          </button>
        </div>
      </div>
    </div>
  )
}

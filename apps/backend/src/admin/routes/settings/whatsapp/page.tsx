import { useState } from "react"
import "../../../styles/interdispo-admin.css"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminPageHeader,
  ArrowPath,
  SectionCard,
  SpinnerIcon,
} from "../../../components/ui"
import { useWhatsAppGateway } from "../../../components/whatsapp/use-whatsapp-gateway"
import { WahaQrPanel } from "../../../components/whatsapp/waha-qr-panel"
import { useAdminAccess } from "../../../lib/admin-access"
import { formatDateTimeId } from "../../../lib/format"

function WhatsAppSettingsContent() {
  const { can } = useAdminAccess()
  const readOnly = !can("action.manage_store_config")
  const {
    snapshot,
    loading,
    busyAction,
    feedback,
    load,
    runAction,
    sendTest,
    clearFeedback,
  } = useWhatsAppGateway()

  const [testPhone, setTestPhone] = useState("")
  const [testMessage, setTestMessage] = useState("")

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Pengaturan Notifikasi"
        title="WhatsApp Gateway (WAHA & Meta)"
        subtitle="Hubungkan nomor WhatsApp pengirim konfirmasi pesanan, pantau koneksi, dan lakukan troubleshooting cepat."
        actions={
          <button
            type="button"
            disabled={loading || busyAction !== null}
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--id-border)] bg-[var(--id-surface)] px-3 py-2 text-xs font-semibold text-[var(--id-heading)] hover:bg-[var(--id-surface-muted)] disabled:opacity-50"
          >
            {loading ? <SpinnerIcon className="w-3.5 h-3.5" /> : <ArrowPath className="w-3.5 h-3.5" />}
            Refresh Status
          </button>
        }
      />

      {feedback ? (
        <AdminFeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={clearFeedback}
        />
      ) : null}

      {loading && !snapshot ? (
        <SectionCard title="Memuat Status WhatsApp Gateway">
          <div className="flex items-center gap-2 text-xs text-[var(--id-text-muted)]">
            <SpinnerIcon className="w-4 h-4" />
            Memeriksa koneksi ke server WAHA...
          </div>
        </SectionCard>
      ) : snapshot ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 flex flex-col gap-y-5">
            <WahaQrPanel
              snapshot={snapshot}
              readOnly={readOnly}
              busyAction={busyAction}
              onAction={(action) => void runAction(action)}
            />

            <SectionCard
              title="Uji Coba Kirim Pesan WhatsApp"
              subtitle="Kirim pesan tes langsung melalui provider aktif untuk memastikan pengiriman berjalan normal."
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!testPhone.trim()) return
                  void sendTest(testPhone, testMessage)
                }}
                className="flex flex-col gap-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-y-1">
                    <label className="text-xs font-medium text-[var(--id-heading)]">
                      Nomor WhatsApp Tujuan
                    </label>
                    <input
                      type="text"
                      value={testPhone}
                      onChange={(e) => setTestPhone(e.target.value)}
                      placeholder="Contoh: 081234567890"
                      disabled={readOnly || busyAction !== null}
                      className="rounded-lg border border-[var(--id-border)] bg-[var(--id-surface)] px-3 py-2 text-xs text-[var(--id-heading)]"
                    />
                  </div>
                  <div className="flex flex-col gap-y-1">
                    <label className="text-xs font-medium text-[var(--id-heading)]">
                      Isi Pesan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={testMessage}
                      onChange={(e) => setTestMessage(e.target.value)}
                      placeholder="Kosongkan untuk pesan standar sistem"
                      disabled={readOnly || busyAction !== null}
                      className="rounded-lg border border-[var(--id-border)] bg-[var(--id-surface)] px-3 py-2 text-xs text-[var(--id-heading)]"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-[var(--id-text-muted)]">
                    Pemeriksaan terakhir: {formatDateTimeId(snapshot.checkedAt)}
                  </span>
                  <button
                    type="submit"
                    disabled={readOnly || busyAction !== null || !testPhone.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--id-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {busyAction === "test" ? <SpinnerIcon className="w-3.5 h-3.5" /> : null}
                    Kirim Pesan Uji Coba
                  </button>
                </div>
              </form>
            </SectionCard>
          </div>

          <div className="flex flex-col gap-y-5">
            <SectionCard
              title="Panduan Troubleshooting Cepat"
              subtitle="Langkah penanganan saat WAHA sering terputus atau gagal kirim."
            >
              <ol className="list-decimal pl-4 space-y-2 text-xs text-[var(--id-text)]">
                <li>
                  <strong>Status STOPPED / FAILED:</strong> Klik <strong>Restart Session</strong> untuk menyambungkan ulang engine WAHA.
                </li>
                <li>
                  <strong>Status SCAN_QR_CODE:</strong> Sesi WhatsApp ter-logout dari ponsel. Scan ulang QR Code yang muncul di panel kiri.
                </li>
                <li>
                  <strong>Status UNREACHABLE:</strong> Pastikan container WAHA aktif (<code>docker compose --profile waha up -d waha</code>) dan <code>WAHA_BASE_URL</code> benar.
                </li>
                <li>
                  <strong>Ganti Nomor Pengirim:</strong> Klik <strong>Putuskan &amp; Ganti Nomor</strong> lalu scan dengan nomor baru.
                </li>
              </ol>
            </SectionCard>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default function WhatsAppSettingsPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.store_settings">
      <WhatsAppSettingsContent />
    </RoutePermissionGuard>
  )
}

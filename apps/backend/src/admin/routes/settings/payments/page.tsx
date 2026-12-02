import { useMemo } from "react"
import "../../../styles/interdispo-admin.css"
import {
  ChannelGroupSection,
  ExpiryPolicyCard,
  GROUP_META,
  GROUP_ORDER,
  getProviderModeBadge,
  usePaymentSettings,
} from "../../../components/payment-settings"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  CreditCard,
  ShieldCheck,
  SpinnerIcon,
} from "../../../components/ui"
import { useAdminAccess } from "../../../lib/admin-access"

function PaymentSettingsContent() {
  const { can } = useAdminAccess()
  const readOnly = !can("action.manage_store_config")
  const {
    settings,
    paymentMode,
    loading,
    saving,
    dirty,
    feedback,
    load,
    updateChannel,
    updatePolicy,
    save,
    clearFeedback,
  } = usePaymentSettings()

  const modeInfo = getProviderModeBadge(paymentMode)
  const channels = settings?.channels ?? []
  const activeCount = useMemo(
    () => channels.filter((ch) => ch.enabled).length,
    [channels]
  )

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Pengaturan Pembayaran"
        badgeIcon={<CreditCard className="w-4 h-4" />}
        title="Metode Pembayaran"
        subtitle="Kelola kanal pembayaran aktif (QRIS, Virtual Account, E-Wallet), label biaya, urutan tampil, dan kebijakan kedaluwarsa tagihan di Storefront Interdispo."
        actions={
          <>
            <span
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.14)",
                border: "1px solid rgba(255, 255, 255, 0.24)",
                color: "#ffffff",
              }}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  modeInfo.isLive ? "bg-emerald-400" : "bg-amber-300"
                }`}
              />
              {modeInfo.label}
            </span>

            <button
              type="button"
              onClick={() => void load()}
              disabled={loading || saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.16)",
                border: "1px solid rgba(255, 255, 255, 0.28)",
                color: "#ffffff",
              }}
            >
              <ArrowPath className="w-3.5 h-3.5" />
              Muat Ulang
            </button>

            {!readOnly ? (
              <button
                type="button"
                onClick={() => void save()}
                disabled={loading || saving || !dirty}
                className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: "#ffffff",
                  color: "#01244d",
                }}
              >
                {saving ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            ) : null}
          </>
        }
      />

      {readOnly ? (
        <AdminFeedbackBanner
          type="info"
          message="Anda hanya punya akses lihat. Untuk mengubah pengaturan pembayaran, minta izin “Ubah Pengaturan Bayar & Kurir” ke Super Admin."
        />
      ) : null}

      {feedback ? (
        <AdminFeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={clearFeedback}
          actionLabel={feedback.type === "error" && !settings ? "Coba Lagi" : undefined}
          onAction={feedback.type === "error" && !settings ? () => void load() : undefined}
        />
      ) : null}

      <AdminKpiStrip
        loading={loading}
        items={[
          {
            label: "Kanal Aktif",
            value: `${activeCount} / ${channels.length}`,
            sub: "Tampil di Checkout & Footer",
            icon: <CheckCircleSolid className="w-4 h-4" />,
            accent: "var(--id-teal)",
          },
          {
            label: "Mode Gateway",
            value: modeInfo.label,
            sub: modeInfo.isLive ? "Transaksi diproses sungguhan" : "Mode simulasi aktif",
            icon: <ShieldCheck className="w-4 h-4" />,
            accent: modeInfo.isLive ? "var(--id-teal)" : "var(--id-primary)",
          },
          {
            label: "Kedaluwarsa Tagihan",
            value: settings ? `${settings.qrisExpiryMinutes}m / ${settings.vaExpiryMinutes}m` : "-",
            sub: "QRIS & E-Wallet / Virtual Account",
            icon: <ClockSolid className="w-4 h-4" />,
            accent: "var(--id-primary)",
          },
          {
            label: "Kebijakan Stok",
            value: settings?.autoCancelOnExpiry ? "Auto-Cancel" : "Manual Admin",
            sub: settings?.autoCancelOnExpiry ? "Reservasi stok dilepas otomatis" : "Perlu pembatalan manual",
            icon: <CreditCard className="w-4 h-4" />,
            accent: "var(--id-primary)",
          },
        ]}
      />

      {loading && !settings ? (
        <div
          className="w-full py-16 flex items-center justify-center gap-2.5 text-xs font-medium rounded-xl border"
          style={{
            backgroundColor: "var(--id-surface)",
            borderColor: "var(--id-border)",
            color: "var(--id-text-muted)",
          }}
        >
          <SpinnerIcon className="w-4 h-4 animate-spin" />
          <span>Memuat konfigurasi metode pembayaran...</span>
        </div>
      ) : settings ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 flex flex-col gap-4">
            {GROUP_ORDER.map((groupKey) => {
              const groupChannels = settings.channels.filter(
                (ch) => ch.group === groupKey
              )
              const meta = GROUP_META[groupKey]
              return (
                <ChannelGroupSection
                  key={groupKey}
                  title={meta.title}
                  subtitle={meta.subtitle}
                  channels={groupChannels}
                  readOnly={readOnly}
                  saving={saving}
                  onUpdateChannel={updateChannel}
                />
              )
            })}
          </div>

          <ExpiryPolicyCard
            settings={settings}
            paymentMode={paymentMode}
            readOnly={readOnly}
            saving={saving}
            dirty={dirty}
            onUpdatePolicy={updatePolicy}
            onSave={() => void save()}
          />
        </div>
      ) : null}
    </div>
  )
}

export default function PaymentSettingsPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.store_settings">
      <PaymentSettingsContent />
    </RoutePermissionGuard>
  )
}

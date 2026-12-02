import { useCallback, useEffect, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"
import type {
  PaymentChannelConfig,
  PaymentFeedbackState,
  PaymentSettingsApiResponse,
  PaymentSettingsConfig,
  ProviderMode,
} from "./types"

type PolicyPatch = Partial<
  Pick<
    PaymentSettingsConfig,
    | "qrisExpiryMinutes"
    | "ewalletExpiryMinutes"
    | "vaExpiryMinutes"
    | "autoCancelOnExpiry"
  >
>

async function parseErrorMessage(
  res: Response,
  fallback: string
): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string }
    if (body?.message) {
      return body.message
    }
  } catch {
    // Ignore non-JSON error responses
  }
  return `${fallback} (HTTP ${res.status})`
}

export function usePaymentSettings() {
  const [settings, setSettings] = useState<PaymentSettingsConfig | null>(null)
  const [paymentMode, setPaymentMode] = useState<ProviderMode>("mock")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [feedback, setFeedback] = useState<PaymentFeedbackState | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setFeedback(null)
    try {
      const res = await rbacFetch("/admin/settings/payments")
      if (!res.ok) {
        throw new Error(
          await parseErrorMessage(res, "Gagal memuat pengaturan pembayaran.")
        )
      }
      const data = (await res.json()) as PaymentSettingsApiResponse
      setSettings(data.settings)
      setPaymentMode(data.paymentMode)
      setDirty(false)
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal memuat pengaturan pembayaran.",
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const updateChannel = useCallback(
    (id: string, patch: Partial<PaymentChannelConfig>) => {
      setSettings((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          channels: prev.channels.map((ch) =>
            ch.id === id ? { ...ch, ...patch } : ch
          ),
        }
      })
      setDirty(true)
    },
    []
  )

  const updatePolicy = useCallback((patch: PolicyPatch) => {
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev))
    setDirty(true)
  }, [])

  const save = useCallback(async () => {
    if (!settings) return
    setSaving(true)
    setFeedback(null)
    try {
      const res = await rbacFetch("/admin/settings/payments", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      })
      if (!res.ok) {
        throw new Error(
          await parseErrorMessage(res, "Gagal menyimpan pengaturan pembayaran.")
        )
      }
      const data = (await res.json()) as PaymentSettingsApiResponse
      setSettings(data.settings)
      setPaymentMode(data.paymentMode)
      setDirty(false)
      const activeCount = data.settings.channels.filter((c) => c.enabled).length
      setFeedback({
        type: "success",
        message: `Pengaturan pembayaran (${activeCount} kanal aktif) berhasil disimpan dan disinkronkan ke Storefront.`,
      })
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan pengaturan pembayaran.",
      })
    } finally {
      setSaving(false)
    }
  }, [settings])

  const clearFeedback = useCallback(() => setFeedback(null), [])

  return {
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
  }
}

import { useCallback, useEffect, useState } from "react"
import { rbacFetch } from "../../lib/admin-access"

export type WahaSessionState =
  | "WORKING"
  | "SCAN_QR_CODE"
  | "STARTING"
  | "STOPPED"
  | "FAILED"
  | "UNREACHABLE"
  | "NOT_CONFIGURED"

export type WahaSessionAction = "start" | "restart" | "stop" | "logout"

export interface WahaStatusSnapshot {
  activeProvider: string
  wahaConfigured: boolean
  reachable: boolean
  session: string
  baseUrlConfigured: boolean
  status: WahaSessionState
  me: { id: string; pushName: string | null } | null
  qrDataUrl: string | null
  errorMessage: string | null
  checkedAt: string
}

export interface GatewayFeedback {
  type: "success" | "error"
  message: string
}

const ACTION_LABELS: Record<WahaSessionAction, string> = {
  start: "Session dimulai",
  restart: "Session WAHA berhasil di-restart",
  stop: "Session dihentikan",
  logout: "Nomor WhatsApp berhasil diputuskan (silakan scan QR baru)",
}

export function useWhatsAppGateway() {
  const [snapshot, setSnapshot] = useState<WahaStatusSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [busyAction, setBusyAction] = useState<WahaSessionAction | "test" | null>(null)
  const [feedback, setFeedback] = useState<GatewayFeedback | null>(null)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await rbacFetch("/admin/settings/whatsapp", { cache: "no-store" })
      const data = (await res.json()) as WahaStatusSnapshot & { error?: string }
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat status WhatsApp Gateway.")
      }
      setSnapshot(data)
    } catch (err) {
      if (!silent) {
        setFeedback({
          type: "error",
          message: err instanceof Error ? err.message : "Gagal memuat status WhatsApp Gateway.",
        })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const state = snapshot?.status
    if (state !== "SCAN_QR_CODE" && state !== "STARTING") return
    const timer = window.setInterval(() => {
      void load(true)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [snapshot?.status, load])

  const runAction = useCallback(async (action: WahaSessionAction) => {
    setBusyAction(action)
    setFeedback(null)
    try {
      const res = await rbacFetch("/admin/settings/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      const data = (await res.json()) as WahaStatusSnapshot & { error?: string }
      if (!res.ok) {
        throw new Error(data.error || "Gagal menjalankan aksi WAHA.")
      }
      setSnapshot(data)
      setFeedback({ type: "success", message: ACTION_LABELS[action] })
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal menjalankan aksi WAHA.",
      })
    } finally {
      setBusyAction(null)
    }
  }, [])

  const sendTest = useCallback(async (phone: string, message?: string) => {
    setBusyAction("test")
    setFeedback(null)
    try {
      const res = await rbacFetch("/admin/settings/whatsapp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message }),
      })
      const data = (await res.json()) as {
        ok?: boolean
        toPhone?: string
        provider?: string
        messageId?: string
        error?: string
      }
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengirim pesan uji coba.")
      }
      setFeedback({
        type: "success",
        message: `Pesan uji coba terkirim ke ${data.toPhone} via ${data.provider} (ID: ${data.messageId}).`,
      })
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal mengirim pesan uji coba.",
      })
    } finally {
      setBusyAction(null)
    }
  }, [])

  return {
    snapshot,
    loading,
    busyAction,
    feedback,
    load,
    runAction,
    sendTest,
    clearFeedback: () => setFeedback(null),
  }
}

import type { MouseEvent } from "react"
import { useEffect, useState, useSyncExternalStore } from "react"
import { useAdminAccess } from "../../lib/admin-access"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatRupiah } from "../../lib/format"
import { BellAlert, ToggleSwitch, XMark } from "../ui"
import { unlockAudio } from "./alert-sound"
import type { OrderAlertEngine } from "./alert-engine"
import { ORDER_ALERT_KIND_LABEL, ORDER_ALERTS_TOAST_MS } from "./constants"
import type { OrderAlertView } from "./types"

function alertHref(alert: OrderAlertView, canOpenOrders: boolean): string {
  return canOpenOrders
    ? `/app/interdispo-orders/${encodeURIComponent(alert.order_id)}`
    : "/app/shipping"
}

function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
}

function AlertLine({
  alert,
  href,
  onOpen,
}: {
  alert: OrderAlertView
  href: string
  onOpen: (event: MouseEvent<HTMLAnchorElement>, alert: OrderAlertView, href: string) => void
}) {
  return (
    <a
      href={href}
      onClick={(e) => onOpen(e, alert, href)}
      className="id-order-alert-line"
      data-kind={alert.kind}
      data-read={alert.read ? "true" : "false"}
    >
      <span className="id-order-alert-line-title">
        {ORDER_ALERT_KIND_LABEL[alert.kind] ?? "Pesanan"} #{alert.display_id}
      </span>
      <span className="id-order-alert-line-meta">
        {alert.amount !== null ? `${formatRupiah(alert.amount)} · ` : ""}
        {formatTime(alert.occurred_at)}
      </span>
    </a>
  )
}

/**
 * Floating bell in the bottom-right corner of every admin page: rings and shows a toast when
 * an order comes in, keeps the last alerts in a panel, and lets staff mute or test the sound.
 */
export function OrderAlertCenter({ engine }: { engine: OrderAlertEngine }) {
  const state = useSyncExternalStore(
    (fn) => engine.subscribe(fn),
    () => engine.getState()
  )
  const { access, can } = useAdminAccess()
  const [open, setOpen] = useState(false)
  const canOpenOrders = can("module.orders")
  const enabled = Boolean(access) && (canOpenOrders || can("module.shipping"))

  useEffect(() => {
    if (!enabled) return
    engine.start()
    return () => engine.stop()
  }, [enabled, engine])

  useEffect(() => {
    if (state.toasts.length === 0) return
    const t = window.setTimeout(() => engine.dismissToasts(), ORDER_ALERTS_TOAST_MS)
    return () => window.clearTimeout(t)
  }, [state.toasts, engine])

  if (!enabled || state.forbidden) return null

  const handleOpen = (event: MouseEvent<HTMLAnchorElement>, alert: OrderAlertView, href: string) => {
    engine.markRead(alert.key)
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    setOpen(false)
    navigateAdmin(href)
  }

  const needsUnlock = state.soundEnabled && !state.audioReady

  return (
    <div className="id-order-alerts" data-interdispo-order-alerts="true">
      {state.toasts.length > 0 && !open ? (
        <div className="id-order-alert-toasts" role="status" aria-live="polite">
          {state.toasts.slice(0, 3).map((alert) => (
            <div key={alert.key} className="id-order-alert-toast" data-kind={alert.kind}>
              <AlertLine alert={alert} href={alertHref(alert, canOpenOrders)} onOpen={handleOpen} />
              <button
                type="button"
                className="id-order-alert-icon-btn"
                aria-label="Tutup notifikasi"
                onClick={() => engine.dismissToasts()}
              >
                <XMark className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {open ? (
        <div className="id-order-alert-panel" role="dialog" aria-label="Notifikasi pesanan">
          <div className="id-order-alert-panel-head">
            <span className="id-order-alert-panel-title">Notifikasi pesanan</span>
            <button
              type="button"
              className="id-order-alert-icon-btn"
              aria-label="Tutup panel"
              onClick={() => setOpen(false)}
            >
              <XMark className="w-4 h-4" />
            </button>
          </div>
          <div className="id-order-alert-panel-controls">
            <ToggleSwitch
              checked={state.soundEnabled}
              onChange={(next) => engine.setSoundEnabled(next)}
              label="Bunyi notifikasi"
              description={
                canOpenOrders
                  ? "Berbunyi saat ada pesanan baru dan saat pembayaran diterima."
                  : "Berbunyi saat pembayaran pesanan diterima dan siap dikemas."
              }
            />
            <button type="button" className="id-order-alert-text-btn" onClick={() => engine.testSound()}>
              Tes bunyi
            </button>
          </div>
          <p className="id-order-alert-hint">
            Biarkan tab admin ini tetap terbuka (boleh di belakang jendela lain) agar bunyi tetap terdengar.
          </p>
          {state.alerts.length === 0 ? (
            <p className="id-order-alert-empty">Belum ada pesanan masuk sejak halaman ini dibuka.</p>
          ) : (
            <div className="id-order-alert-list">
              {state.alerts.map((alert) => (
                <AlertLine
                  key={alert.key}
                  alert={alert}
                  href={alertHref(alert, canOpenOrders)}
                  onOpen={handleOpen}
                />
              ))}
            </div>
          )}
          {state.unread > 0 ? (
            <button type="button" className="id-order-alert-text-btn" onClick={() => engine.markAllRead()}>
              Tandai semua sudah dibaca
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="id-order-alert-dock">
        {needsUnlock ? (
          <button type="button" className="id-order-alert-unlock" onClick={() => engine.testSound()}>
            Klik untuk mengaktifkan bunyi notifikasi
          </button>
        ) : null}
        <button
          type="button"
          className="id-order-alert-bell"
          data-muted={state.soundEnabled ? "false" : "true"}
          aria-label={`Notifikasi pesanan${state.unread > 0 ? `, ${state.unread} belum dibaca` : ""}`}
          aria-expanded={open}
          onClick={() => {
            unlockAudio()
            setOpen((v) => !v)
          }}
        >
          <BellAlert className="w-5 h-5" />
          {state.unread > 0 ? (
            <span className="id-order-alert-badge">{state.unread > 99 ? "99+" : state.unread}</span>
          ) : null}
        </button>
      </div>
    </div>
  )
}

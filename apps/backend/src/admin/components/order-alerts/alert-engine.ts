import {
  countUnread,
  keysToRing,
  mergeAlerts,
  nextSince,
  takeFreshAlerts,
  titleWithCount,
  trimSeen,
} from "./alert-state"
import { isAudioReady, onAudioReadyChange, playOrderChime, unlockAudio } from "./alert-sound"
import {
  ORDER_ALERTS_ENDPOINT,
  ORDER_ALERTS_ERROR_POLL_MS,
  ORDER_ALERTS_MAX_SEEN,
  ORDER_ALERTS_POLL_MS,
  STORAGE_PLAYED_KEYS,
  STORAGE_PLAYED_MAX,
  STORAGE_SOUND_ENABLED,
} from "./constants"
import { LOCATION_EVENT } from "../../lib/admin-navigation"
import { createPollTicker, type PollTicker } from "./poll-ticker"
import type { OrderAlert, OrderAlertState, OrderAlertsResponse } from "./types"

type Listener = (state: OrderAlertState) => void

function readSoundPref(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_SOUND_ENABLED) !== "off"
  } catch {
    return true
  }
}

function readPlayed(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_PLAYED_KEYS)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === "string") : []
  } catch {
    return []
  }
}

function writePlayed(keys: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_PLAYED_KEYS, JSON.stringify(keys.slice(-STORAGE_PLAYED_MAX)))
  } catch {
    // Private mode / quota: each tab then rings on its own, which is acceptable.
  }
}

/**
 * Polls new orders while an admin tab is open and rings the chime. One engine per page,
 * started when the notifier mounts and stopped on sign-out.
 */
export class OrderAlertEngine {
  private state: OrderAlertState = {
    alerts: [],
    unread: 0,
    toasts: [],
    soundEnabled: readSoundPref(),
    audioReady: isAudioReady(),
    forbidden: false,
  }
  private listeners = new Set<Listener>()
  private seen = new Set<string>()
  private cursor: string | null = null
  private inFlight = false
  private ticker: PollTicker | null = null
  private cleanup: Array<() => void> = []

  getState(): OrderAlertState {
    return this.state
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  start(): void {
    if (this.ticker) return
    const gesture = () => unlockAudio()
    window.addEventListener("pointerdown", gesture, true)
    window.addEventListener("keydown", gesture, true)
    const onVisible = () => {
      if (document.visibilityState === "visible") void this.poll()
    }
    document.addEventListener("visibilitychange", onVisible)
    const offAudio = onAudioReadyChange(() => this.set({ audioReady: isAudioReady() }))
    // Medusa rewrites document.title on navigation; put the unread count back afterwards.
    const onNavigate = () => window.setTimeout(() => this.applyTitle(), 50)
    window.addEventListener(LOCATION_EVENT, onNavigate)
    window.addEventListener("popstate", onNavigate)
    this.cleanup.push(
      () => window.removeEventListener(LOCATION_EVENT, onNavigate),
      () => window.removeEventListener("popstate", onNavigate),
      () => window.removeEventListener("pointerdown", gesture, true),
      () => window.removeEventListener("keydown", gesture, true),
      () => document.removeEventListener("visibilitychange", onVisible),
      offAudio
    )
    this.ticker = createPollTicker(() => void this.poll(), ORDER_ALERTS_POLL_MS)
    void this.poll()
  }

  stop(): void {
    this.ticker?.stop()
    this.ticker = null
    this.cleanup.forEach((fn) => fn())
    this.cleanup = []
    this.cursor = null
    this.set({ alerts: [], toasts: [], unread: 0 })
  }

  setSoundEnabled(enabled: boolean): void {
    try {
      window.localStorage.setItem(STORAGE_SOUND_ENABLED, enabled ? "on" : "off")
    } catch {
      // ignore
    }
    this.set({ soundEnabled: enabled })
    if (enabled) {
      unlockAudio()
      playOrderChime("new_order")
    }
  }

  /** Plays the chime once so staff can check their speaker volume. */
  testSound(): void {
    unlockAudio()
    window.setTimeout(() => playOrderChime("new_order"), 60)
  }

  markAllRead(): void {
    const alerts = this.state.alerts.map((a) => (a.read ? a : { ...a, read: true }))
    this.set({ alerts, unread: 0, toasts: [] })
  }

  markRead(key: string): void {
    const alerts = this.state.alerts.map((a) => (a.key === key ? { ...a, read: true } : a))
    this.set({ alerts, unread: countUnread(alerts), toasts: this.state.toasts.filter((t) => t.key !== key) })
  }

  dismissToasts(): void {
    this.set({ toasts: [] })
  }

  private async poll(): Promise<void> {
    if (this.inFlight || !this.ticker) return
    this.inFlight = true
    try {
      const url = this.cursor
        ? `${ORDER_ALERTS_ENDPOINT}?since=${encodeURIComponent(nextSince(this.cursor))}`
        : ORDER_ALERTS_ENDPOINT
      const res = await fetch(url, { credentials: "include", cache: "no-store" })
      if (res.status === 401 || res.status === 403) {
        this.set({ forbidden: res.status === 403 })
        this.ticker?.setInterval(ORDER_ALERTS_ERROR_POLL_MS * 10)
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as OrderAlertsResponse
      const isBootstrap = this.cursor === null
      this.cursor = data.server_time
      this.ticker?.setInterval(ORDER_ALERTS_POLL_MS)
      if (this.state.forbidden) this.set({ forbidden: false })
      if (!isBootstrap) this.handleAlerts(data.alerts ?? [])
    } catch {
      this.ticker?.setInterval(ORDER_ALERTS_ERROR_POLL_MS)
    } finally {
      this.inFlight = false
    }
  }

  private handleAlerts(incoming: OrderAlert[]): void {
    const fresh = takeFreshAlerts(incoming, this.seen)
    trimSeen(this.seen, ORDER_ALERTS_MAX_SEEN)
    if (fresh.length === 0) return

    const alerts = mergeAlerts(this.state.alerts, fresh, Date.now())
    const toasts = alerts.filter((a) => fresh.some((f) => f.key === a.key))
    this.set({ alerts, unread: countUnread(alerts), toasts })

    if (!this.state.soundEnabled) return
    const played = readPlayed()
    const ring = keysToRing(fresh.map((f) => f.key), played)
    if (ring.length === 0) return
    writePlayed([...played, ...ring])
    const kind = fresh.some((f) => f.kind === "new_order" && ring.includes(f.key)) ? "new_order" : "paid"
    playOrderChime(kind)
  }

  private set(patch: Partial<OrderAlertState>): void {
    this.state = { ...this.state, ...patch }
    this.applyTitle()
    this.listeners.forEach((fn) => fn(this.state))
  }

  private applyTitle(): void {
    if (typeof document === "undefined") return
    const next = titleWithCount(document.title, this.state.unread)
    if (next !== document.title) document.title = next
  }
}

import type { OrderAlertKind } from "./types"

/**
 * Notification chime made with the Web Audio API: no audio file to fetch, so nothing for the
 * CSP media-src to allow. Browsers keep a new AudioContext suspended until the user clicks or
 * types on the page; `unlock()` is called from those gestures.
 */
type AudioContextCtor = typeof AudioContext

let ctx: AudioContext | null = null
const readyListeners = new Set<() => void>()

function getCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

function getContext(): AudioContext | null {
  if (ctx) return ctx
  const Ctor = getCtor()
  if (!Ctor) return null
  try {
    ctx = new Ctor()
    ctx.addEventListener("statechange", () => readyListeners.forEach((fn) => fn()))
  } catch {
    ctx = null
  }
  return ctx
}

export function isAudioReady(): boolean {
  return ctx?.state === "running"
}

export function onAudioReadyChange(fn: () => void): () => void {
  readyListeners.add(fn)
  return () => readyListeners.delete(fn)
}

/** Must run inside a user gesture (click/keydown) to take effect. */
export function unlockAudio(): void {
  const c = getContext()
  if (!c) return
  if (c.state === "suspended") {
    void c.resume().then(() => readyListeners.forEach((fn) => fn())).catch(() => undefined)
  }
}

const NOTES: Record<OrderAlertKind, number[]> = {
  // Rising three-note chime for a new order, two bright notes for a payment.
  new_order: [784, 988, 1319],
  paid: [1047, 1568],
}

export function playOrderChime(kind: OrderAlertKind): boolean {
  const c = getContext()
  if (!c || c.state !== "running") return false
  const notes = NOTES[kind] ?? NOTES.new_order
  const start = c.currentTime + 0.02
  const step = 0.16
  notes.forEach((freq, i) => {
    const t = start + i * step
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.35, t + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
    osc.connect(gain).connect(c.destination)
    osc.start(t)
    osc.stop(t + 0.5)
  })
  return true
}

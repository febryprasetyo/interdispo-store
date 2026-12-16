/**
 * Calls `onTick` every `intervalMs`. Prefers a tiny dedicated Worker because browsers throttle
 * main-thread timers in background tabs (Chrome: once a minute), and CS often keeps the admin
 * tab behind another window. Falls back to setInterval when a Worker cannot be created.
 */
export interface PollTicker {
  setInterval(ms: number): void
  stop(): void
}

const WORKER_SOURCE = `
let id = null
self.onmessage = (e) => {
  if (id !== null) clearInterval(id)
  id = null
  if (e.data > 0) id = setInterval(() => self.postMessage(0), e.data)
}
`

export function createPollTicker(onTick: () => void, intervalMs: number): PollTicker {
  let worker: Worker | null = null
  let url: string | null = null
  let timer: ReturnType<typeof setInterval> | null = null
  let current = intervalMs

  try {
    url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }))
    worker = new Worker(url)
    worker.onmessage = () => onTick()
    worker.onerror = () => {
      worker?.terminate()
      worker = null
      startFallback()
    }
  } catch {
    worker = null
  }

  function startFallback() {
    if (timer !== null) clearInterval(timer)
    timer = setInterval(onTick, current)
  }

  function apply() {
    if (worker) worker.postMessage(current)
    else startFallback()
  }

  apply()

  return {
    setInterval(ms: number) {
      if (ms === current) return
      current = ms
      apply()
    },
    stop() {
      if (worker) {
        worker.postMessage(0)
        worker.terminate()
        worker = null
      }
      if (url) URL.revokeObjectURL(url)
      if (timer !== null) clearInterval(timer)
      timer = null
    },
  }
}

export type CounterTone = "muted" | "warning" | "danger"

/** "24/60"; tone warning at >= 90% of max, danger above max; muted otherwise. No max -> null. */
export function charCounter(length: number, max?: number): { text: string; tone: CounterTone } | null {
  if (!max) return null
  const tone: CounterTone = length > max ? "danger" : length >= max * 0.9 ? "warning" : "muted"
  return { text: `${length}/${max}`, tone }
}

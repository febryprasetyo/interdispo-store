/**
 * Logout wipes the browser-held cart so the next person on a shared device (clinic, office)
 * neither sees nor checks out the previous customer's items or pending order.
 *
 * AuthProvider wraps CartProvider, so logout signals the cart through a window event (same tab)
 * and a localStorage marker (other open tabs receive it as a `storage` event).
 */
export const CART_RESET_EVENT = "interdispo:cart-reset"
export const CART_RESET_MARKER_KEY = "interdispo_storefront_cart_reset_at"

export function requestCartReset(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(CART_RESET_MARKER_KEY, String(Date.now()))
  } catch {
    // Storage disabled: the same-tab event below still clears this tab.
  }
  window.dispatchEvent(new Event(CART_RESET_EVENT))
}

/** Subscribes to cart resets from this tab and from other tabs; returns the unsubscribe function. */
export function onCartReset(handler: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === CART_RESET_MARKER_KEY) handler()
  }
  window.addEventListener(CART_RESET_EVENT, handler)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(CART_RESET_EVENT, handler)
    window.removeEventListener("storage", onStorage)
  }
}

/**
 * The account-cart sync debounces saves. Logout must save the latest cart while the session
 * cookie is still valid, so the sync registers a flusher that logout awaits first.
 */
let cartFlusher: (() => Promise<void>) | null = null

export function registerCartFlusher(flusher: (() => Promise<void>) | null): void {
  cartFlusher = flusher
}

export async function flushCartBeforeLogout(): Promise<void> {
  if (!cartFlusher) return
  try {
    await cartFlusher()
  } catch {
    // A failed save must never block logout.
  }
}

"use client"

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react"
import { useAuth } from "@/context/AuthContext"
import type { CartItem } from "@/context/CartContext"
import { fetchSavedCart, hydrateSavedLines, pushSavedCart, readCartOwner, toSavedLines, writeCartOwner } from "./account-cart"
import { onCartReset, registerCartFlusher } from "./cart-reset"
import { mergeRestoredItems } from "./order-cart-backup"

const SAVE_DEBOUNCE_MS = 700

/**
 * Keeps the cart of a logged-in customer saved on their account (Tokopedia/Shopee style):
 * - on login, the saved cart is loaded; a guest cart in this browser is merged into it;
 * - while logged in, every change is saved (debounced);
 * - on logout the browser cart is wiped (see cart-reset) but the account copy stays.
 * If the saved cart or the catalog cannot be loaded, syncing stays off so nothing is overwritten.
 */
export function useAccountCartSync(
  items: CartItem[],
  setItems: Dispatch<SetStateAction<CartItem[]>>,
  hydrated: boolean
): void {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [syncUser, setSyncUser] = useState<string | null>(null)
  const loadedUserRef = useRef<string | null>(null)
  const itemsRef = useRef(items)
  const lastSavedRef = useRef<string>("")
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  itemsRef.current = items

  // Load (and merge) the account cart when a customer becomes logged in.
  useEffect(() => {
    if (!hydrated) return
    if (!userId) {
      setSyncUser(null) // session lost or not yet known: pause saving, keep the browser cart
      return
    }
    if (loadedUserRef.current === userId) {
      setSyncUser(userId)
      return
    }
    let cancelled = false

    void (async () => {
      try {
        const saved = await fetchSavedCart()
        if (!saved || cancelled) return
        const accountItems = await hydrateSavedLines(saved.items)
        if (cancelled) return

        const owner = readCartOwner()
        const local = itemsRef.current
        // Guest cart (no owner) joins the account cart; a cart this account left here earlier is
        // replaced by the server copy (it may have changed on another device).
        const next = !owner && local.length > 0 ? mergeRestoredItems(accountItems, local) : accountItems

        setItems(next)
        writeCartOwner(userId)
        lastSavedRef.current = JSON.stringify(toSavedLines(accountItems))
        loadedUserRef.current = userId
        setSyncUser(userId)
      } catch {
        // Catalog unreachable: leave the browser cart as it is and do not save over the account cart.
      }
    })()

    return () => {
      cancelled = true
    }
  }, [hydrated, userId, setItems])

  // Save every change of a synced cart (debounced).
  useEffect(() => {
    if (!syncUser || syncUser !== userId) return
    const payload = JSON.stringify(toSavedLines(items))
    if (payload === lastSavedRef.current) return
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      void pushSavedCart(JSON.parse(payload)).then((ok) => {
        if (ok) lastSavedRef.current = payload
      })
    }, SAVE_DEBOUNCE_MS)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [items, syncUser, userId])

  // Logout awaits this so the last change is saved before the session cookie is cleared.
  useEffect(() => {
    registerCartFlusher(async () => {
      if (!loadedUserRef.current || loadedUserRef.current !== userId) return
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = null
      const payload = JSON.stringify(toSavedLines(itemsRef.current))
      if (payload === lastSavedRef.current) return
      if (await pushSavedCart(JSON.parse(payload))) lastSavedRef.current = payload
    })
    return () => registerCartFlusher(null)
  }, [userId])

  // Logout (this tab or another): stop syncing and forget the owner of the wiped browser cart.
  useEffect(
    () =>
      onCartReset(() => {
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = null
        loadedUserRef.current = null
        lastSavedRef.current = ""
        writeCartOwner(null)
        setSyncUser(null)
      }),
    []
  )
}

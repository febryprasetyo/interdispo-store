"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { CheckoutPointsQuote } from "@interdispo/shared-types"
import { fetchPointsQuote, type CheckoutCompleteRequest } from "./checkout-api"

/**
 * Poin Dispo on the checkout: loads what the signed-in customer can use on the current cart and
 * promo, and spends the maximum when switched on. The server re-checks everything at submit.
 */
export function usePointsRedeem(params: {
  isLoggedIn: boolean
  items: CheckoutCompleteRequest["items"]
  promoCode?: string
}) {
  const { isLoggedIn, items, promoCode } = params
  const [quote, setQuote] = useState<CheckoutPointsQuote | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isOn, setIsOn] = useState(false)
  const [refreshTick, setRefreshTick] = useState(0)

  const cartKey = useMemo(() => JSON.stringify({ items, promoCode: promoCode ?? "" }), [items, promoCode])

  useEffect(() => {
    if (!isLoggedIn || items.length === 0) {
      setQuote(null)
      return
    }
    let ignore = false
    setIsLoading(true)
    const timer = setTimeout(() => {
      fetchPointsQuote(JSON.parse(cartKey) as { items: CheckoutCompleteRequest["items"]; promoCode?: string })
        .then((next) => {
          if (!ignore) setQuote(next)
        })
        .catch(() => {
          if (!ignore) setQuote(null)
        })
        .finally(() => {
          if (!ignore) setIsLoading(false)
        })
    }, 300)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cartKey captures items + promo
  }, [isLoggedIn, cartKey, refreshTick])

  const usablePoints = quote?.usablePoints ?? 0
  const active = isOn && usablePoints > 0
  const pointsToRedeem = active ? usablePoints : 0
  const pointsDiscount = active ? quote?.discountAmount ?? 0 : 0

  /** After the server rejected the points (balance changed): switch off and reload the quote. */
  const resetAfterConflict = useCallback(() => {
    setIsOn(false)
    setRefreshTick((n) => n + 1)
  }, [])

  return { quote, isLoading, isOn: active, setIsOn, pointsToRedeem, pointsDiscount, resetAfterConflict }
}

export type PointsRedeemState = ReturnType<typeof usePointsRedeem>

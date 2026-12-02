import { useEffect, useState } from "react"
import { type CmsLookupProduct, searchAdminProducts } from "./cms-api"

/** Resolves product ids to lookup records (kept in the given order). */
export function usePickedProducts(ids: string[]) {
  const [products, setProducts] = useState<CmsLookupProduct[]>([])
  const key = ids.join(",")

  useEffect(() => {
    if (!key) {
      setProducts([])
      return
    }
    let cancelled = false
    searchAdminProducts({ ids: key.split(","), limit: 20 })
      .then((list) => {
        if (!cancelled) setProducts(list)
      })
      .catch(() => {
        if (!cancelled) setProducts([])
      })
    return () => {
      cancelled = true
    }
  }, [key])

  return products
}

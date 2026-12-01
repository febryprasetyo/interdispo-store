import storeConfigJson from "@/mocks/data/store-config.json"
import type { StoreConfigResponse } from "../types"

export function mockGetStoreConfig(): StoreConfigResponse {
  const raw = storeConfigJson as StoreConfigResponse
  return {
    paymentMethods: raw.paymentMethods
      .filter((item) => item.is_active)
      .sort((a, b) => a.sort_order - b.sort_order),
    shippingPartners: raw.shippingPartners
      .filter((item) => item.is_active)
      .sort((a, b) => a.sort_order - b.sort_order),
    marketplaces: raw.marketplaces
      .filter((item) => item.is_active && Boolean(item.url))
      .sort((a, b) => a.sort_order - b.sort_order),
  }
}

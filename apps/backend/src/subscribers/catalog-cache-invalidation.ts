import type { SubscriberConfig } from "@medusajs/framework"
import { invalidateCatalogCache } from "../lib/catalog"

/**
 * Admin product / variant / category / price edits go through Medusa workflows, which emit these events.
 * Dropping the cached catalog makes the change visible on the next storefront request instead of after the
 * cache TTL (other processes still catch up within CATALOG_CACHE_TTL_MS).
 */
export default async function catalogCacheInvalidation(): Promise<void> {
  invalidateCatalogCache()
}

export const config: SubscriberConfig = {
  event: [
    "product.created",
    "product.updated",
    "product.deleted",
    "product-variant.created",
    "product-variant.updated",
    "product-variant.deleted",
    "product-category.created",
    "product-category.updated",
    "product-category.deleted",
  ],
}

import { Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import { createProductCategoriesWorkflow } from "@medusajs/medusa/core-flows"
import type { ImportCategory, ImportLog } from "./types"

/**
 * Ensures every manifest category exists (matched by handle). Existing categories are left as they
 * are; only missing ones are created. Returns handle -> { id, name }.
 */
export async function upsertCategories(
  container: MedusaContainer,
  categories: ImportCategory[],
  apply: boolean,
  log: ImportLog
): Promise<Map<string, { id: string; name: string }>> {
  const products = container.resolve(Modules.PRODUCT)
  const existing = await products.listProductCategories(
    { handle: categories.map((c) => c.handle) },
    { select: ["id", "handle", "name"] }
  )
  const byHandle = new Map(existing.map((c) => [c.handle, { id: c.id, name: c.name }]))

  const missing = categories.filter((c) => !byHandle.has(c.handle))
  for (const c of categories) {
    log("kategori", `${c.handle}: ${byHandle.has(c.handle) ? "sudah ada" : "BARU"}`)
  }
  if (!apply || missing.length === 0) return byHandle

  const { result } = await createProductCategoriesWorkflow(container).run({
    input: {
      product_categories: missing.map((c) => ({
        name: c.name,
        handle: c.handle,
        description: c.description,
        rank: c.rank,
        is_active: true,
        is_internal: false,
        metadata: { accent_color: c.accent_color, icon_name: c.icon_name },
      })),
    },
  })
  for (const c of result) {
    byHandle.set(c.handle, { id: c.id, name: c.name })
    log("kategori", `dibuat ${c.handle} (${c.id})`)
  }
  return byHandle
}

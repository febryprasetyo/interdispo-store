import { Modules } from "@medusajs/framework/utils"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  createProductsWorkflow,
  updateProductsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows"
import { uploadProductImages } from "./images"
import type { ImportLog, ImportOptions, ImportProduct } from "./types"

export interface ProductContext {
  categories: Map<string, { id: string; name: string }>
  salesChannelId: string
  shippingProfileId: string
}

const VARIANT_TITLE = "Standar"
const OPTION_TITLE = "Varian"

/** Same metadata shape the Admin product form writes (see admin/components/product-form). */
function buildMetadata(p: ImportProduct, category: { id: string; name: string }, imageUrls: string[]) {
  const { length, width, height } = p.dimensions
  return {
    ...p.metadata,
    short_name: p.short_name,
    is_best_deal: false,
    is_best_seller: false,
    requires_unboxing_video: true,
    specs: p.specs,
    compare_at_price: null,
    original_price: null,
    discount_percent: 0,
    dimensions_cm: `${length} × ${width} × ${height} cm`,
    image_url: imageUrls[0] ?? null,
    category_id: category.id,
    category_name: category.name,
    /** Source photo names; a re-run only re-uploads photos when this list changes. */
    import_images: p.images,
  }
}

function variantMetadata(p: ImportProduct) {
  return { price: p.price, original_price: null, compare_at_price: null, discount_percent: 0 }
}

function sameList(a: unknown, b: string[]): boolean {
  return Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i])
}

/**
 * Creates the product when its handle is new, otherwise updates content, price and status.
 * Returns the variant SKU so stock can be set afterwards.
 */
export async function upsertProduct(
  container: MedusaContainer,
  p: ImportProduct,
  ctx: ProductContext,
  opts: ImportOptions,
  log: ImportLog
): Promise<void> {
  const productService = container.resolve(Modules.PRODUCT)
  const [existing] = await productService.listProducts(
    { handle: p.handle },
    { relations: ["variants", "images"] }
  )
  const category = ctx.categories.get(p.category)
  log("produk", `${p.sku} ${p.handle}: ${existing ? "UPDATE" : "BARU"} (${p.images.length} foto, Rp${p.price}, stok ${p.stock})`)
  if (!opts.apply) return
  if (!category) throw new Error(`Kategori ${p.category} belum ada`)

  const keepImages = existing && sameList(existing.metadata?.import_images, p.images)
  const imageUrls = keepImages
    ? (existing.images ?? []).sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)).map((i) => i.url)
    : await uploadProductImages(container, opts.dir, p.images)

  const base = {
    title: p.title,
    handle: p.handle,
    description: p.description,
    status: opts.status,
    discountable: true,
    weight: p.weight,
    length: p.dimensions.length,
    width: p.dimensions.width,
    height: p.dimensions.height,
    thumbnail: imageUrls[0],
    images: imageUrls.map((url) => ({ url })),
    category_ids: [category.id],
    metadata: buildMetadata(p, category, imageUrls),
  }

  if (!existing) {
    await createProductsWorkflow(container).run({
      input: {
        products: [
          {
            ...base,
            sales_channels: [{ id: ctx.salesChannelId }],
            shipping_profile_id: ctx.shippingProfileId,
            options: [{ title: OPTION_TITLE, values: [VARIANT_TITLE] }],
            variants: [
              {
                title: VARIANT_TITLE,
                sku: p.sku,
                manage_inventory: true,
                allow_backorder: false,
                options: { [OPTION_TITLE]: VARIANT_TITLE },
                prices: [{ amount: p.price, currency_code: "idr" }],
                metadata: variantMetadata(p),
              },
            ],
          },
        ],
      },
    })
    log("produk", `dibuat ${p.handle}`)
    return
  }

  await updateProductsWorkflow(container).run({
    input: { selector: { id: existing.id }, update: base },
  })
  const variant = existing.variants?.find((v) => v.sku === p.sku) ?? existing.variants?.[0]
  if (variant) {
    await updateProductVariantsWorkflow(container).run({
      input: {
        selector: { id: variant.id },
        update: {
          sku: p.sku,
          prices: [{ amount: p.price, currency_code: "idr" }],
          metadata: { ...(variant.metadata ?? {}), ...variantMetadata(p) },
        },
      },
    })
  }
  log("produk", `diperbarui ${p.handle}${keepImages ? " (foto tetap)" : " (foto diunggah ulang)"}`)
}

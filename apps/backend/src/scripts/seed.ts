import { Client } from "pg"
import * as fs from "fs"
import * as path from "path"
import * as dotenv from "dotenv"

dotenv.config()

interface RawCategory {
  id: string
  slug: string
  name: string
  description: string
  skuCount: number
}

interface RawProduct {
  id: string
  slug: string
  sku: string
  title: string
  shortName: string
  categoryId: string
  categorySlug: string
  categoryName: string
  price: number
  originalPrice: number
  discountPercent: number
  stock: number
  isBestDeal: boolean
  isBestSeller: boolean
  metadata: {
    nie_akd_akl: string | null
    kemasan_unit: string
    brand: string
    sterilitas?: string
    requires_unboxing_video: boolean
  }
  weightGrams: number
  dimensionsCm: string
  description: string
  imageUrl: string
}

async function runSeed() {
  const connectionString =
    process.env.DIRECT_DATABASE_URL ||
    process.env.DATABASE_URL ||
    "postgres://interdispo:915d9a019bb69333d823a421a85546e4@127.0.0.1:5436/bmhp_ecommerce"

  console.log("Seeding database via PostgreSQL client...")
  const client = new Client({ connectionString })
  await client.connect()

  try {
    await client.query("BEGIN")

    // 1. Gudang Pusat Interdispo (Stock Location)
    const stockLocationId = "sloc_gudang_pusat_surabaya"
    console.log("Seeding Stock Location: Gudang Pusat Interdispo Surabaya...")
    await client.query(
      `
      INSERT INTO stock_location (id, name, metadata, created_at, updated_at)
      VALUES ($1, $2, $3, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        metadata = EXCLUDED.metadata,
        updated_at = NOW();
      `,
      [
        stockLocationId,
        "Gudang Pusat Interdispo Surabaya",
        JSON.stringify({
          city: "Surabaya",
          province: "Jawa Timur",
          postal_code: "60293",
          address: "Kawasan Industri Rungkut Megah Raya Blok D-12, Surabaya",
          is_central_warehouse: true,
        }),
      ]
    )

    // 2. Load Mock Categories & Products
    const mockCatPath = path.resolve(
      __dirname,
      "../../../../apps/storefront/src/mocks/data/categories.json"
    )
    const mockProdPath = path.resolve(
      __dirname,
      "../../../../apps/storefront/src/mocks/data/products.json"
    )

    const categories: RawCategory[] = JSON.parse(
      fs.readFileSync(mockCatPath, "utf-8")
    )
    const products: RawProduct[] = JSON.parse(
      fs.readFileSync(mockProdPath, "utf-8")
    )

    console.log(`Seeding ${categories.length} Produk Medis Categories...`)
    for (let i = 0; i < categories.length; i++) {
      const cat = categories[i]
      const mpath = `${cat.id}.`
      await client.query(
        `
        INSERT INTO product_category (id, name, handle, description, mpath, is_active, rank, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, true, $6, NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          handle = EXCLUDED.handle,
          description = EXCLUDED.description,
          mpath = EXCLUDED.mpath,
          is_active = true,
          rank = EXCLUDED.rank,
          updated_at = NOW();
        `,
        [cat.id, cat.name, cat.slug, cat.description, mpath, i]
      )
    }

    console.log(`Seeding ${products.length} Produk Medis (47 SKU) + Inventory Items & Levels...`)
    for (const prod of products) {
      const prodId = `prod_${prod.sku.toLowerCase().replace(/[^a-z0-9]/g, "_")}`
      const variantId = `var_${prod.sku.toLowerCase().replace(/[^a-z0-9]/g, "_")}`
      const inventoryItemId = `inv_${prod.sku.toLowerCase().replace(/[^a-z0-9]/g, "_")}`
      const invLevelId = `ilev_${prod.sku.toLowerCase().replace(/[^a-z0-9]/g, "_")}`

      // Insert/update Product
      await client.query(
        `
        INSERT INTO product (
          id, title, handle, description, status, weight, metadata, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, 'published', $5, $6, NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          handle = EXCLUDED.handle,
          description = EXCLUDED.description,
          status = 'published',
          weight = EXCLUDED.weight,
          metadata = EXCLUDED.metadata,
          updated_at = NOW();
        `,
        [
          prodId,
          prod.title,
          prod.slug,
          prod.description,
          prod.weightGrams,
          JSON.stringify({
            nie_akd_akl: prod.metadata.nie_akd_akl,
            kemasan_unit: prod.metadata.kemasan_unit,
            brand: prod.metadata.brand || "INTERDISPO",
            sterilitas: prod.metadata.sterilitas || "Non-Steril",
            requires_unboxing_video: prod.metadata.requires_unboxing_video ?? true,
            dimensions_cm: prod.dimensionsCm,
            short_name: prod.shortName,
            is_best_deal: prod.isBestDeal,
            is_best_seller: prod.isBestSeller,
            image_url: prod.imageUrl,
            category_id: prod.categoryId,
            category_name: prod.categoryName,
          }),
        ]
      )

      // Link Product to Category
      await client.query(
        `
        INSERT INTO product_category_product (product_id, product_category_id)
        VALUES ($1, $2)
        ON CONFLICT DO NOTHING;
        `,
        [prodId, prod.categoryId]
      )

      // Insert Product Variant
      await client.query(
        `
        INSERT INTO product_variant (
          id, product_id, title, sku, manage_inventory, weight, metadata, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, true, $5, $6, NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET
          product_id = EXCLUDED.product_id,
          title = EXCLUDED.title,
          sku = EXCLUDED.sku,
          manage_inventory = true,
          weight = EXCLUDED.weight,
          metadata = EXCLUDED.metadata,
          updated_at = NOW();
        `,
        [
          variantId,
          prodId,
          prod.shortName || prod.title,
          prod.sku,
          prod.weightGrams,
          JSON.stringify({
            price: prod.price,
            original_price: prod.originalPrice,
            discount_percent: prod.discountPercent,
            stock: prod.stock,
          }),
        ]
      )

      // Insert Inventory Item
      await client.query(
        `
        INSERT INTO inventory_item (
          id, sku, title, description, weight, requires_shipping, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET
          sku = EXCLUDED.sku,
          title = EXCLUDED.title,
          description = EXCLUDED.description,
          weight = EXCLUDED.weight,
          updated_at = NOW();
        `,
        [inventoryItemId, prod.sku, prod.title, prod.description, prod.weightGrams]
      )

      // Insert Inventory Level with Stocked Quantity
      await client.query(
        `
        INSERT INTO inventory_level (
          id, inventory_item_id, location_id, stocked_quantity, reserved_quantity, incoming_quantity, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, 0, 0, NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET
          stocked_quantity = EXCLUDED.stocked_quantity,
          updated_at = NOW();
        `,
        [invLevelId, inventoryItemId, stockLocationId, prod.stock]
      )
    }

    await client.query("COMMIT")
    console.log("Seed finished successfully: 1 Gudang Pusat, 6 Kategori, 47 SKU Produk Medis.")
  } catch (error) {
    await client.query("ROLLBACK")
    console.error("Error running seed:", error)
    process.exit(1)
  } finally {
    await client.end()
  }
}

if (require.main === module) {
  runSeed()
}

export { runSeed }

import { Client } from "pg"
import * as dotenv from "dotenv"

dotenv.config()

async function configureIndonesiaStore() {
  const connectionString =
    process.env.DIRECT_DATABASE_URL ||
    process.env.DATABASE_URL ||
    "postgres://interdispo:915d9a019bb69333d823a421a85546e4@127.0.0.1:5436/bmhp_ecommerce"

  console.log("Connecting to PostgreSQL to configure Indonesia Region, IDR Currency, and 0% Tax...")
  const client = new Client({ connectionString })
  await client.connect()

  try {
    await client.query("BEGIN")

    // 1. Get Store ID
    const storeRes = await client.query("SELECT id, name FROM store LIMIT 1")
    if (storeRes.rows.length === 0) {
      throw new Error("No store found in database!")
    }
    const storeId = storeRes.rows[0].id
    console.log(`Found Store ID: ${storeId}`)

    // 2. Ensure Region 'Indonesia' exists
    const regionId = "reg_indonesia"
    console.log("Configuring Region: Indonesia (IDR)...")
    await client.query(
      `
      INSERT INTO region (id, name, currency_code, automatic_taxes, created_at, updated_at)
      VALUES ($1, $2, 'idr', true, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        currency_code = EXCLUDED.currency_code,
        automatic_taxes = true,
        updated_at = NOW();
      `,
      [regionId, "Indonesia"]
    )

    // 3. Link Country 'id' to Region
    console.log("Linking Country 'id' (Indonesia) to Region 'reg_indonesia'...")
    await client.query(
      `
      UPDATE region_country
      SET region_id = $1, updated_at = NOW()
      WHERE iso_2 = 'id';
      `,
      [regionId]
    )

    // 4. Configure Store: Default Region, Default Location, Store Name
    console.log("Updating Store settings (Name: Interdispo Indonesia, Default Region: Indonesia)...")
    await client.query(
      `
      UPDATE store
      SET
        name = 'Interdispo Indonesia',
        default_region_id = $1,
        default_location_id = 'sloc_gudang_pusat_surabaya',
        updated_at = NOW()
      WHERE id = $2;
      `,
      [regionId, storeId]
    )

    // 5. Clean up Currencies: Remove non-IDR, set IDR as default
    console.log("Setting IDR as the sole default currency in store_currency...")
    // Delete non-idr currencies from store_currency
    await client.query(
      `
      DELETE FROM store_currency
      WHERE store_id = $1 AND currency_code != 'idr';
      `,
      [storeId]
    )

    // Insert or update IDR in store_currency
    await client.query(
      `
      INSERT INTO store_currency (id, currency_code, is_default, store_id, created_at, updated_at)
      VALUES ($1, 'idr', true, $2, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        is_default = true,
        updated_at = NOW();
      `,
      [`stocur_idr_${storeId}`, storeId]
    )

    // 6. Link Region Payment Provider
    console.log("Linking payment provider 'pp_system_default' to Region...")
    await client.query(
      `
      INSERT INTO region_payment_provider (id, region_id, payment_provider_id, created_at, updated_at)
      VALUES ($1, $2, 'pp_system_default', NOW(), NOW())
      ON CONFLICT (region_id, payment_provider_id) DO NOTHING;
      `,
      [`rpp_${regionId}_default`, regionId]
    )

    // 7. Configure Tax Region for Country 'id'
    console.log("Configuring Tax Region for Indonesia (id) with 0% Tax Rate (B2C Focus)...")
    const taxRegionId = "taxreg_id"
    await client.query(
      `
      INSERT INTO tax_region (id, provider_id, country_code, created_at, updated_at)
      VALUES ($1, 'tp_system', 'id', NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        provider_id = 'tp_system',
        country_code = 'id',
        updated_at = NOW();
      `,
      [taxRegionId]
    )

    // 8. Configure Tax Rate: 0% default (Bebas Pajak / Nett B2C)
    const taxRateId = "txr_id_zero"
    await client.query(
      `
      INSERT INTO tax_rate (id, rate, code, name, is_default, is_combinable, tax_region_id, created_at, updated_at)
      VALUES ($1, 0.0, 'PPN0', 'Bebas PPN (0% - B2C Retail)', true, false, $2, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        rate = 0.0,
        code = 'PPN0',
        name = EXCLUDED.name,
        is_default = true,
        updated_at = NOW();
      `,
      [taxRateId, taxRegionId]
    )

    // 9. Configure Price Preference (Tax inclusive for IDR and Region Indonesia)
    console.log("Setting price preference: tax inclusive for IDR and Region Indonesia...")
    await client.query(
      `
      DELETE FROM price_preference WHERE attribute = 'currency_code' AND value = 'eur';
      `
    )

    await client.query(
      `
      INSERT INTO price_preference (id, attribute, value, is_tax_inclusive, created_at, updated_at)
      VALUES ('prpref_idr', 'currency_code', 'idr', true, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        is_tax_inclusive = true,
        updated_at = NOW();
      `
    )

    await client.query(
      `
      INSERT INTO price_preference (id, attribute, value, is_tax_inclusive, created_at, updated_at)
      VALUES ('prpref_reg_id', 'region_id', $1, true, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        is_tax_inclusive = true,
        updated_at = NOW();
      `,
      [regionId]
    )

    await client.query("COMMIT")
    console.log("SUCCESS! Store configured:")
    console.log("  - Store Name: Interdispo Indonesia")
    console.log("  - Sole Currency: IDR (Rupiah, default)")
    console.log("  - Default Region: Indonesia (ID)")
    console.log("  - Tax Region: Indonesia (0% B2C focus, tax inclusive)")
  } catch (error) {
    await client.query("ROLLBACK")
    console.error("Failed to configure store:", error)
    process.exit(1)
  } finally {
    await client.end()
  }
}

configureIndonesiaStore()

import { getPgPool } from "../../db"

export interface ShippingAreaSeedRow {
  id: string
  label: string
  city: string
  district: string
  province: string
  postal_code: string
  zone_multiplier: number
  instant_available: boolean
}

export const SHIPPING_AREA_SEEDS: ShippingAreaSeedRow[] = [
  // Jabodetabek (instant_available = true)
  { id: "area_jkt_cakung", label: "Cakung, Kota Jakarta Timur, DKI Jakarta 13920", city: "Kota Jakarta Timur", district: "Cakung", province: "DKI Jakarta", postal_code: "13920", zone_multiplier: 1.0, instant_available: true },
  { id: "area_jkt_pulogadung", label: "Pulo Gadung, Kota Jakarta Timur, DKI Jakarta 13260", city: "Kota Jakarta Timur", district: "Pulo Gadung", province: "DKI Jakarta", postal_code: "13260", zone_multiplier: 1.0, instant_available: true },
  { id: "area_jkt_kelapagading", label: "Kelapa Gading, Kota Jakarta Utara, DKI Jakarta 14240", city: "Kota Jakarta Utara", district: "Kelapa Gading", province: "DKI Jakarta", postal_code: "14240", zone_multiplier: 1.0, instant_available: true },
  { id: "area_jkt_menteng", label: "Menteng, Kota Jakarta Pusat, DKI Jakarta 10310", city: "Kota Jakarta Pusat", district: "Menteng", province: "DKI Jakarta", postal_code: "10310", zone_multiplier: 1.0, instant_available: true },
  { id: "area_jkt_setiabudi", label: "Setiabudi, Kota Jakarta Selatan, DKI Jakarta 12910", city: "Kota Jakarta Selatan", district: "Setiabudi", province: "DKI Jakarta", postal_code: "12910", zone_multiplier: 1.0, instant_available: true },
  { id: "area_jkt_kebayoran", label: "Kebayoran Baru, Kota Jakarta Selatan, DKI Jakarta 12110", city: "Kota Jakarta Selatan", district: "Kebayoran Baru", province: "DKI Jakarta", postal_code: "12110", zone_multiplier: 1.0, instant_available: true },
  { id: "area_jkt_grogol", label: "Grogol Petamburan, Kota Jakarta Barat, DKI Jakarta 11450", city: "Kota Jakarta Barat", district: "Grogol Petamburan", province: "DKI Jakarta", postal_code: "11450", zone_multiplier: 1.0, instant_available: true },
  { id: "area_bks_bekasibarat", label: "Bekasi Barat, Kota Bekasi, Jawa Barat 17134", city: "Kota Bekasi", district: "Bekasi Barat", province: "Jawa Barat", postal_code: "17134", zone_multiplier: 1.1, instant_available: true },
  { id: "area_dpk_beji", label: "Beji, Kota Depok, Jawa Barat 16421", city: "Kota Depok", district: "Beji", province: "Jawa Barat", postal_code: "16421", zone_multiplier: 1.1, instant_available: true },
  { id: "area_tng_serpong", label: "Serpong, Kota Tangerang Selatan, Banten 15310", city: "Kota Tangerang Selatan", district: "Serpong", province: "Banten", postal_code: "15310", zone_multiplier: 1.1, instant_available: true },
  { id: "area_bgr_bogortengah", label: "Bogor Tengah, Kota Bogor, Jawa Barat 16121", city: "Kota Bogor", district: "Bogor Tengah", province: "Jawa Barat", postal_code: "16121", zone_multiplier: 1.15, instant_available: true },
  // Java
  { id: "area_bdg_coblong", label: "Coblong, Kota Bandung, Jawa Barat 40132", city: "Kota Bandung", district: "Coblong", province: "Jawa Barat", postal_code: "40132", zone_multiplier: 1.25, instant_available: false },
  { id: "area_smg_tembalang", label: "Tembalang, Kota Semarang, Jawa Tengah 50275", city: "Kota Semarang", district: "Tembalang", province: "Jawa Tengah", postal_code: "50275", zone_multiplier: 1.4, instant_available: false },
  { id: "area_ygk_depok", label: "Depok, Kabupaten Sleman, DI Yogyakarta 55281", city: "Kabupaten Sleman", district: "Depok", province: "DI Yogyakarta", postal_code: "55281", zone_multiplier: 1.45, instant_available: false },
  { id: "area_sby_gubeng", label: "Gubeng, Kota Surabaya, Jawa Timur 60281", city: "Kota Surabaya", district: "Gubeng", province: "Jawa Timur", postal_code: "60281", zone_multiplier: 1.5, instant_available: false },
  { id: "area_mlg_klojen", label: "Klojen, Kota Malang, Jawa Timur 65111", city: "Kota Malang", district: "Klojen", province: "Jawa Timur", postal_code: "65111", zone_multiplier: 1.55, instant_available: false },
  // Bali & Nusa Tenggara
  { id: "area_dps_denpasarselatan", label: "Denpasar Selatan, Kota Denpasar, Bali 80227", city: "Kota Denpasar", district: "Denpasar Selatan", province: "Bali", postal_code: "80227", zone_multiplier: 1.8, instant_available: false },
  // Sumatra
  { id: "area_mdn_medanpetisah", label: "Medan Petisah, Kota Medan, Sumatera Utara 20112", city: "Kota Medan", district: "Medan Petisah", province: "Sumatera Utara", postal_code: "20112", zone_multiplier: 2.1, instant_available: false },
  { id: "area_plg_ilirbarat", label: "Ilir Barat I, Kota Palembang, Sumatera Selatan 30137", city: "Kota Palembang", district: "Ilir Barat I", province: "Sumatera Selatan", postal_code: "30137", zone_multiplier: 1.85, instant_available: false },
  { id: "area_pku_tampan", label: "Tuah Madani, Kota Pekanbaru, Riau 28293", city: "Kota Pekanbaru", district: "Tuah Madani", province: "Riau", postal_code: "28293", zone_multiplier: 2.0, instant_available: false },
  // Kalimantan
  { id: "area_bpn_balikpapanselatan", label: "Balikpapan Selatan, Kota Balikpapan, Kalimantan Timur 76114", city: "Kota Balikpapan", district: "Balikpapan Selatan", province: "Kalimantan Timur", postal_code: "76114", zone_multiplier: 2.25, instant_available: false },
  { id: "area_ptk_pontianakselatan", label: "Pontianak Selatan, Kota Pontianak, Kalimantan Barat 78121", city: "Kota Pontianak", district: "Pontianak Selatan", province: "Kalimantan Barat", postal_code: "78121", zone_multiplier: 2.15, instant_available: false },
  // Sulawesi
  { id: "area_mks_panakkukang", label: "Panakkukang, Kota Makassar, Sulawesi Selatan 90231", city: "Kota Makassar", district: "Panakkukang", province: "Sulawesi Selatan", postal_code: "90231", zone_multiplier: 2.35, instant_available: false },
  { id: "area_mdo_wenang", label: "Wenang, Kota Manado, Sulawesi Utara 95111", city: "Kota Manado", district: "Wenang", province: "Sulawesi Utara", postal_code: "95111", zone_multiplier: 2.6, instant_available: false },
]

let seedPromise: Promise<void> | null = null

/**
 * Lazily seeds the small sample area list once per process (`ON CONFLICT DO NOTHING`).
 * Skipped once the full village-level directory has been imported (area-directory-import.ts).
 */
export function ensureShippingAreasSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const pool = getPgPool()
      const directory = await pool
        .query(`SELECT 1 FROM interdispo_shipping_areas WHERE village IS NOT NULL LIMIT 1`)
        .catch(() => ({ rows: [] as unknown[] }))
      if (directory.rows.length > 0) return
      for (const row of SHIPPING_AREA_SEEDS) {
        await pool.query(
          `INSERT INTO interdispo_shipping_areas
             (id, label, city, district, province, postal_code, zone_multiplier, instant_available, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
           ON CONFLICT (id) DO NOTHING`,
          [
            row.id,
            row.label,
            row.city,
            row.district,
            row.province,
            row.postal_code,
            row.zone_multiplier,
            row.instant_available,
          ]
        )
      }
    })().catch((err) => {
      seedPromise = null
      throw err
    })
  }
  return seedPromise
}

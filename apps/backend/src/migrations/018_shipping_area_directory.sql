-- Direktori wilayah Indonesia sampai kelurahan/desa + kode pos + koordinat.
-- Mengisi interdispo_shipping_areas agar input alamat checkout tidak memanggil Biteship Maps API.
-- Data diimpor oleh run-migrations.js dari src/data/wilayah-kodepos.tsv.gz (lihat area-directory-import.ts).

ALTER TABLE interdispo_shipping_areas
  ADD COLUMN IF NOT EXISTS village TEXT,
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS dataset_version TEXT;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_shipping_areas_label_trgm
  ON interdispo_shipping_areas USING gin (LOWER(label) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_shipping_areas_hierarchy
  ON interdispo_shipping_areas (province, city, district)
  WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS interdispo_dataset_versions (
  name TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  row_count INTEGER NOT NULL DEFAULT 0,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

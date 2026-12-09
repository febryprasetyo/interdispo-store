-- Keranjang tersimpan per akun pelanggan (lintas perangkat). Satu baris per pelanggan;
-- `items` berisi baris ringan (slug, sku/variant, qty). Harga & stok selalu diambil ulang dari katalog.
CREATE TABLE IF NOT EXISTS interdispo_customer_carts (
  customer_id TEXT PRIMARY KEY REFERENCES customer(id) ON DELETE CASCADE,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

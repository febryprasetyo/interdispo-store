# Data wilayah

`wilayah-kodepos.tsv.gz` — direktori wilayah Indonesia (38 provinsi, 514 kota/kabupaten,
7.285 kecamatan, 83.762 kelurahan/desa) lengkap dengan kode pos dan koordinat. Diimpor ke
tabel `interdispo_shipping_areas` oleh `run-migrations` (lihat
`src/lib/providers/biteship/area-directory-import.ts`), sehingga input alamat checkout tidak
memanggil Biteship Maps API.

Bangun ulang dengan `node scripts/build-wilayah-kodepos.mjs`. Migrasi berikutnya otomatis
mengimpor ulang bila isi file berubah (versi = hash SHA-256 file).

Sumber:
- Nama & kode wilayah: [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah) (MIT),
  Kepmendagri No 300.2.2-2138 Tahun 2025.
- Kode pos: [cahyadsn/wilayah_kodepos](https://github.com/cahyadsn/wilayah_kodepos) (MIT).
- Koordinat: [sooluh/kodepos](https://github.com/sooluh/kodepos) (Apache-2.0); kelurahan
  tanpa padanan memakai titik tengah kecamatan/kota.

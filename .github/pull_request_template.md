## Ringkasan

<!-- Apa yang berubah dan kenapa. Tautkan issue: Closes #… -->

## Area terdampak

- [ ] Checkout / pembayaran / stok (wajib reviewer kedua atau QA sign-off)
- [ ] RBAC / Admin
- [ ] Skema DB (migrasi baru)
- [ ] Kontrak API (`packages/shared-types`)
- [ ] Storefront UI
- [ ] Infra / deploy / CI

## Definition of Done

- [ ] CI hijau (Verification Gate + DB Constraint Tests)
- [ ] Logika baru/berubah punya unit test; bug fix punya test yang gagal tanpa perbaikannya
- [ ] Migrasi DB re-runnable, diuji di DB bersih, constraint baru punya test di `tests/db-constraints/`
- [ ] Kontrak API diperbarui di `packages/shared-types`
- [ ] UI dicek di mobile 375px & desktop; Admin memakai token `--id-*`, tanpa emoji
- [ ] Tidak ada secret / `.env` / dump DB / data pelanggan di diff
- [ ] Traceability matrix diperbarui bila menyentuh 3 Jaminan Transaksi
- [ ] Runbook/dokumentasi diperbarui bila perilaku operasional berubah

## Cara verifikasi

<!-- Perintah test yang dijalankan, langkah manual, screenshot sebelum/sesudah. -->

## Risiko & rollback

<!-- Apa yang bisa rusak, cara mendeteksi, cara rollback (infra/scripts/deploy.sh rollback, migrasi balik, dsb.). -->

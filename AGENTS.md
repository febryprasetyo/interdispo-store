# Workspace Rules: Interdispo E-Commerce (`apps/backend` + `apps/storefront` + `packages/`)

Dokumen ini melengkapi **Global Coding Standards** (`global-coding-standards`) dengan aturan spesifik proyek Interdispo.

## 1. Kepatuhan Modular & Audit 500 Baris
* Seluruh kode baru, refactor, atau perubahan total logika bisnis **wajib** mengikuti pola modular (`types.ts`, `constants.ts`, `hooks/`, `components/`, dan orkestrator tipis `<= 300` baris) dengan batas mutlak **`<= 500` baris per file**.
* Jalankan `npm run check:lines` (mengeksekusi [check-file-lines.mjs](file:///home/cmc/app/interdispo/scripts/check-file-lines.mjs)) setelah setiap perubahan kode untuk memastikan **0 pelanggaran** batas 500 baris.

## 2. Kebijakan Zero Akronim Lama Kategori Produk
* **Dilarang keras** memunculkan akronim lama kategori produk (pola regex `b[m]hp`, tanpa membedakan huruf besar/kecil) di **file mana pun**: kode backend/frontend, UI Admin & Storefront, metadata SEO, pesan error, mock/seed data, nama komponen/route, konfigurasi Docker/infra, nama database, network, volume, dan dokumentasi.
* Gunakan terminologi umum yang bersih: `"Produk Medis"`, `"Alat Kesehatan"`, `"Perlengkapan Medis"`, `"Katalog Produk"`, `"Video Unboxing Paket"`.
* Penamaan infrastruktur memakai `interdispo`: database `interdispo_sandbox` (sandbox) dan `interdispo_production` (production), Docker network `interdispo_internal`, compose project `interdispo-dev` / `interdispo-prod`.

## 3. Shared UI Kit & Utilitas yang Wajib Dipakai Ulang
* **Admin (`apps/backend/src/admin/`):**
  * UI Kit: `components/ui/` (`AdminPageHeader`, `AdminKpiStrip`, `AdminFeedbackBanner`, `AdminModal`, `ConfirmDeleteModal`, `SectionCard`, `ToggleSwitch`, serta ikon dari `admin-icons.tsx`).
  * Helper: `lib/admin-navigation.ts` (`LOCATION_EVENT`, `navigateAdmin`), `lib/format.ts` (`formatRupiah`, `formatDateId`, `getStatusToneStyle`).
* **Storefront (`apps/storefront/src/`):**
  * UI Kit: `components/ui/` (`Breadcrumb`, `ModalDialog`, `StatusBadge`, `EmptyStateCard`).
  * Mock & API: Domain mocks di `lib/api/mocks/*`, kontrak tipe bersama di `packages/shared-types/src/index.ts` (`MedicalProductMetadata`; tidak ada tipe berawalan akronim lama).

## 4. Aturan Teknis Medusa v2 Admin & Storefront
* **Tema Admin:** Seluruh UI Admin wajib memakai semantic CSS variables `--id-*` dari `apps/backend/src/admin/styles/interdispo-admin.css` (Admin hanya Light Mode; dark mode dikunci mati oleh `lib/force-light-theme.ts`); **zero emoji** di UI.
* **Widget Medusa Admin:** Jangan menaruh file helper `.ts` di dalam `apps/backend/src/admin/widgets/**` (karena `@medusajs/admin-vite-plugin` hanya mem-parse `.tsx` di direktori `widgets/`). Simpan helper atau sub-komponen widget di `apps/backend/src/admin/components/**`.
* **Routing & API Prefix:** Route produk kustom Admin menggunakan `/app/catalog-products` (hindari `/app/products` bawaan Medusa). Prefix public Storefront API menggunakan `/store/interdispo/*`.

## 5. Verification Gate Proyek
Sebelum menyatakan pekerjaan selesai, jalankan dan pastikan lulus:
1. `npm run check:lines`
2. `cd apps/storefront && npm run typecheck` (dan `npm run build` untuk perubahan besar)
3. `cd apps/backend && npx tsc --noEmit`
4. `git grep -niE "b[m]hp"` (harus `0` kemunculan di seluruh repo)

## 6. Aturan Baku Auto-Commit Git
* Setiap kali selesai melakukan perubahan kode, konfigurasi, atau workflow **dan** Verification Gate di atas lulus, agent **wajib langsung melakukan `git commit`** secara otomatis tanpa menunggu diminta.
* Sebelum `git add` / `git commit`, wajib periksa `git status` untuk memastikan **tidak ada** file sensitif (`.env`, private key, token, atau dump database) yang ikut ter-stage.
* Gunakan format pesan **Conventional Commits** yang ringkas dan jelas (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`).
* `git push` ke `origin` dilakukan setelah commit apabila diminta atau memang menjadi bagian dari alur deploy yang disetujui.

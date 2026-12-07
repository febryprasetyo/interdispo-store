# Interdispo Store — E-Commerce Platform Repository

Dokumentasi perencanaan, desain, dan infrastruktur pengembangan ulang (*rebuild*) platform e-commerce **Interdispo Store — Produk Medis & Alat Kesehatan** (100% Single-Brand Consumer B2C, baseline navigasi [onemedstore.id](https://onemedstore.id/)), menggunakan arsitektur modern non-WordPress (**Medusa.js v2 + Next.js 15 + PostgreSQL 16 + PgBouncer + Dual Redis 7 + Meilisearch + Caddy + Midtrans Core API + Biteship**).

### Ringkasan Arsitektur & Keputusan Kunci
- **Model Bisnis:** 100% Single-Brand B2C Ritel Interdispo — **6 kategori utama (47 SKU awal)**, 1 Gudang Pusat (*Dedicated Web Stock*, siap multi-gudang v2.0).
- **3 Jaminan Transaksi Mutlak:** Zero Double Order, Zero Stock Conflict / Overselling, Zero Duplicate Payment.
- **Pembayaran Native Inline:** **Midtrans Core API (2-State Inline, Zero Popup Snap)** + **Guest Payment Recovery** (tombol *Back* aman, *Sticky Recovery Banner*, *Magic Payment Link*, *Ganti Metode Pembayaran*, dan *Batalkan & Kembalikan Cart*).
- **Strategi Infrastruktur Multi-Tier (Scale-Up Tanpa Rewrite):**
  - **Fase 1 (Go-Live Startup — Default):** **VPS Rumahweb XL (`4 vCPU, 8 GB RAM, 160 GB SSD`)** via [docker-compose.prod.yml](./docker-compose.prod.yml) — nyaman untuk ±100–300+ order/hari & 50–100 *concurrent users*.
  - **Fase 2 (Scale-Up Target Penuh):** **VPS Rumahweb X2L (`8 vCPU, 16 GB RAM, 300 GB SSD`)** via [docker-compose.x2l.yml](./docker-compose.x2l.yml) — target **1.000+ order/hari** & lonjakan promo 300 *concurrent users*.
  - **Fase 3 (Scale-Out Masa Depan):** Pisah VPS Data vs VPS Aplikasi / Managed DB (>3.000–5.000+ order/hari).
  - **Edge, Proxy & Storage:** **Cloudflare CDN/WAF** + **Caddy 2.8** (Auto-HTTPS & HTTP/3) + **Cloudflare R2** (100% media produk + *encrypted DB backups*).

---

## Peta Dokumen Utama

| No | Dokumen | Path | Fokus Utama |
|---:|---|---|---|
| 1 | **Master Design (UI/UX & Design System)** | [2026-11-26-master-design.md](./docs/design/2026-11-26-master-design.md) | Visual flat clinical Interdispo (`#014EA2`), Design Tokens (Tailwind v4), 6 kategori (47 SKU), Wireframe 8 layar utama, Midtrans Core API 2-State Inline & Figma Source of Truth |
| 2 | **Product Requirements Document (PRD)** | [2026-11-26-interdispo-ecommerce-prd.md](./docs/prd/2026-11-26-interdispo-ecommerce-prd.md) | Audit gap `onemedstore.id`, persona, kebutuhan fungsional & non-fungsional, strategi XL → X2L, KPI & kriteria penerimaan |
| 3 | **Software Design Document (SDD Spec)** | [2026-11-26-interdispo-ecommerce-design.md](./docs/superpowers/specs/2026-11-26-interdispo-ecommerce-design.md) | Arsitektur sistem multi-tier, ERD & SQL constraints, kontrak API (Midtrans Core API, Biteship, Guest Recovery), Notification Adapter (Email + WAHA/Meta) |
| 4 | **Implementation & Task Plan (SDD Plan)** | [2026-11-26-interdispo-ecommerce.md](./docs/superpowers/plans/2026-11-26-interdispo-ecommerce.md) | Shared TypeScript interfaces, checklist fase 0–4 (TDD), strategi concurrency test (Vitest) & load test (k6) |
| 5 | **VPS Rumahweb Ops & Scale-Up Runbook** | [vps-rumahweb-runbook.md](./docs/ops/vps-rumahweb-runbook.md) | Alokasi Docker XL (8 GB) & X2L (16 GB), tuning PostgreSQL/PgBouncer/Dual Redis/Caddy, Scale-Up Playbook, DNS Email, WAHA → Meta & backup R2 |
| 6 | **Session Handover Context** | [HANDOVER_CONTEXT.md](./docs/HANDOVER_CONTEXT.md) | Ringkasan padat seluruh keputusan terkunci & titik lanjut implementasi untuk agent/developer |
| 7 | **Arsip Transcript Chat** | [transcript-2026-11-26.jsonl](./docs/session-archive/transcript-2026-11-26.jsonl) | Log lengkap sesi diskusi & perencanaan awal |
| 8 | **SDD Konfirmasi Pesanan WhatsApp & Magic Link** | [2026-12-02-whatsapp-order-confirmation-sdd.md](./docs/superpowers/specs/2026-12-02-whatsapp-order-confirmation-sdd.md) | Arsitektur notifikasi WA guest settlement, 1-Click Magic Link Tracking (HMAC-SHA256), adapter `mock`/`waha`/`meta`, BullMQ + `interdispo_notification_logs`, dan UI Admin |
| 9 | **Implementation Plan Konfirmasi Pesanan WhatsApp** | [2026-12-02-whatsapp-order-confirmation.md](./docs/superpowers/plans/2026-12-02-whatsapp-order-confirmation.md) | Rencana tugas TDD 6 fase: migrasi & shared types, token tracking, adapter WA, BullMQ outbox + hook Midtrans, endpoint & UI Admin, serta verification gate |

---

## Status Proyek & Quick Start Infrastruktur

- **Fase Saat Ini:** **Phase 0 Selesai** (Monorepo, Docker Compose Dev + Prod XL 8 GB + Override X2L 16 GB, Caddy dinamis, PostgreSQL/PgBouncer multi-tier, R2 backup script, dan seluruh dokumentasi selaras) → **Siap masuk Phase 1** (Scaffold Medusa.js v2 & migrasi database).
- **Direktori Proyek:** `/home/cmc/app/interdispo`

```bash
# Development lokal
docker compose up -d postgres pgbouncer redis-core redis-cache meilisearch

# Produksi Fase 1 — VPS Rumahweb XL (4 vCPU, 8 GB RAM, 160 GB SSD)
docker compose -f docker-compose.prod.yml up -d

# Produksi Fase 2 — Scale-Up VPS Rumahweb X2L (8 vCPU, 16 GB RAM, 300 GB SSD)
docker compose -f docker-compose.prod.yml -f docker-compose.x2l.yml up -d
```

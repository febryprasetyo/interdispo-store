import type {
  InterdispoRole,
  ModulePermissionKey,
  PermissionKey,
  RbacAuditLogRecord,
  RbacUserRecord,
  SensitiveActionKey,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }

export interface ModulePermissionDescriptor {
  key: ModulePermissionKey
  label: string
  description: string
}

export interface SensitiveActionDescriptor {
  key: SensitiveActionKey
  label: string
  description: string
  parentModules: ModulePermissionKey[]
}

export const ROLE_OPTIONS: Array<{
  value: InterdispoRole
  label: string
  summary: string
}> = [
  {
    value: "super_admin",
    label: "Super Admin",
    summary: "Akses penuh seluruh modul & aksi sensitif (terkunci ON).",
  },
  {
    value: "admin_cs",
    label: "Admin CS & Order",
    summary: "Dashboard, pesanan, retur, pelanggan (aksi sensitif default OFF).",
  },
  {
    value: "warehouse_staff",
    label: "Staf Gudang",
    summary: "Pengiriman & resi, inventaris, stock opname, & dispatch pickup.",
  },
]

export const MODULE_DESCRIPTORS: ModulePermissionDescriptor[] = [
  {
    key: "module.dashboard",
    label: "Dashboard & Analitik",
    description: "Ringkasan KPI, grafik penjualan, dan antrean harian.",
  },
  {
    key: "module.orders",
    label: "Pesanan & Draft Pesanan",
    description: "Daftar pesanan ritel dan draft order pelanggan.",
  },
  {
    key: "module.shipping",
    label: "Pengiriman & Resi (Gudang)",
    description: "Antrean kemas kurir, resi Biteship, dan pelacakan.",
  },
  {
    key: "module.returns",
    label: "Retur & Refund",
    description: "Verifikasi klaim retur dan video unboxing paket.",
  },
  {
    key: "module.products",
    label: "Katalog Produk & Master Izin Edar",
    description: "Kelola katalog produk, kategori, varian, dan AKD/AKL.",
  },
  {
    key: "module.inventory",
    label: "Inventaris & Stock Opname (Gudang)",
    description: "Stok fisik, reservasi stok, dan audit stock opname.",
  },
  {
    key: "module.customers",
    label: "Pelanggan",
    description: "Database pelanggan dan pengelompokan pelanggan.",
  },
  {
    key: "module.promotions",
    label: "Promosi & Harga",
    description: "Voucher, campaign Free Gift, dan daftar harga.",
  },
  {
    key: "module.store_settings",
    label: "Pengaturan Toko",
    description: "Konfigurasi toko, lokasi gudang, pembayaran, dan konten.",
  },
  {
    key: "module.team_access",
    label: "Tim & Hak Akses",
    description: "Kelola akun staf, role preset, dan toggle override RBAC.",
  },
]

export const SENSITIVE_ACTION_DESCRIPTORS: SensitiveActionDescriptor[] = [
  {
    key: "action.approve_refund",
    label: "Approve Retur, Pembatalan & Refund",
    description: "Memutuskan persetujuan retur, cancel pesanan, dan refund Midtrans.",
    parentModules: ["module.returns", "module.orders"],
  },
  {
    key: "action.adjust_inventory",
    label: "Adjust Stok Fisik & Commit Opname",
    description: "Mengubah angka stok fisik gudang dan reservasi stok aktif.",
    parentModules: ["module.inventory"],
  },
  {
    key: "action.export_csv",
    label: "Export CSV Pesanan, Laporan & Opname",
    description: "Mengunduh data transaksi, pelanggan, dan berita acara opname.",
    parentModules: ["module.dashboard", "module.orders", "module.inventory"],
  },
  {
    key: "action.dispatch_pickup",
    label: "Request Pickup Biteship & Label Massal",
    description: "Memicu penjemputan kurir eksternal dan cetak label pengiriman.",
    parentModules: ["module.shipping"],
  },
  {
    key: "action.manage_pricing_promo",
    label: "Ubah Harga Produk, Promo & Free Gift",
    description: "Memodifikasi harga jual produk, voucher diskon, dan promo.",
    parentModules: ["module.promotions", "module.products"],
  },
  {
    key: "action.manage_master_akd",
    label: "Kelola Master Izin Edar AKD/AKL",
    description: "Menambah, mengubah, atau menghapus nomor izin edar Kemenkes RI.",
    parentModules: ["module.products"],
  },
  {
    key: "action.manage_store_config",
    label: "Ubah Pengaturan Bayar, Kurir & Storefront",
    description: "Mengubah kanal pembayaran aktif, opsi kurir, dan pengaturan toko.",
    parentModules: ["module.store_settings"],
  },
]

export const ACTION_PARENTS: Record<SensitiveActionKey, ModulePermissionKey[]> = {
  "action.approve_refund": ["module.returns", "module.orders"],
  "action.adjust_inventory": ["module.inventory"],
  "action.export_csv": ["module.dashboard", "module.orders", "module.inventory"],
  "action.dispatch_pickup": ["module.shipping"],
  "action.manage_pricing_promo": ["module.promotions", "module.products"],
  "action.manage_master_akd": ["module.products"],
  "action.manage_store_config": ["module.store_settings"],
}

export type ToggleBadgeKind = "default" | "custom_on" | "custom_off" | "parent_off"

export interface TeamAccessPresetMap {
  super_admin: Record<PermissionKey, boolean>
  admin_cs: Record<PermissionKey, boolean>
  warehouse_staff: Record<PermissionKey, boolean>
}

export type {
  InterdispoRole,
  ModulePermissionKey,
  PermissionKey,
  RbacAuditLogRecord,
  RbacUserRecord,
  SensitiveActionKey,
}

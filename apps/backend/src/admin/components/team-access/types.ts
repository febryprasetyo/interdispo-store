import type {
  AdminAccountState,
  AdminAccountStatus,
  AdminCredentialIssueResponse,
  InterdispoRole,
  ModulePermissionKey,
  PermissionKey,
  RbacAuditLogRecord,
  RbacRoleRecord,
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

export const MODULE_DESCRIPTORS: ModulePermissionDescriptor[] = [
  {
    key: "module.dashboard",
    label: "Dashboard & Analitik",
    description: "Ringkasan KPI, grafik penjualan, dan antrean harian.",
  },
  {
    key: "module.orders",
    label: "Pesanan & Draf Pesanan",
    description: "Daftar pesanan dan draf pesanan pelanggan.",
  },
  {
    key: "module.shipping",
    label: "Pengiriman & Resi (Gudang)",
    description: "Antrean pengemasan, resi, dan pelacakan pengiriman.",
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
    description: "Data pelanggan dan grup pelanggan.",
  },
  {
    key: "module.promotions",
    label: "Promosi & Harga",
    description: "Voucher, kampanye hadiah, dan daftar harga.",
  },
  {
    key: "module.store_settings",
    label: "Pengaturan Toko",
    description: "Konfigurasi toko, lokasi gudang, dan pembayaran.",
  },
  {
    key: "module.storefront_cms",
    label: "Tampilan Toko (CMS)",
    description: "Melihat konten toko online: banner, kategori, promo, artikel, dan lokasi toko.",
  },
  {
    key: "module.team_access",
    label: "Tim & Hak Akses",
    description: "Kelola akun staf, peran, dan hak akses khusus.",
  },
]

export const SENSITIVE_ACTION_DESCRIPTORS: SensitiveActionDescriptor[] = [
  {
    key: "action.approve_refund",
    label: "Setujui Retur, Pembatalan & Refund",
    description: "Menyetujui retur, membatalkan pesanan, dan memproses refund.",
    parentModules: ["module.returns", "module.orders"],
  },
  {
    key: "action.adjust_inventory",
    label: "Sesuaikan Stok Fisik & Simpan Opname",
    description: "Mengubah angka stok fisik gudang dan reservasi stok aktif.",
    parentModules: ["module.inventory"],
  },
  {
    key: "action.export_csv",
    label: "Ekspor CSV Pesanan, Laporan & Opname",
    description: "Mengunduh data transaksi, pelanggan, dan berita acara opname.",
    parentModules: ["module.dashboard", "module.orders", "module.inventory"],
  },
  {
    key: "action.dispatch_pickup",
    label: "Minta Pickup Kurir & Cetak Label Massal",
    description: "Meminta penjemputan kurir dan mencetak label pengiriman.",
    parentModules: ["module.shipping"],
  },
  {
    key: "action.manage_pricing_promo",
    label: "Ubah Harga Produk, Promo & Hadiah",
    description: "Mengubah harga jual produk, voucher diskon, dan promo.",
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
    label: "Ubah Pengaturan Bayar & Kurir",
    description: "Mengubah metode pembayaran aktif, pilihan kurir, dan pengaturan toko.",
    parentModules: ["module.store_settings"],
  },
  {
    key: "action.manage_storefront_cms",
    label: "Kelola & Publikasikan Tampilan Toko",
    description: "Menyimpan perubahan banner, promo, etalase kategori, artikel, dan info lokasi toko.",
    parentModules: ["module.storefront_cms"],
  },
  {
    key: "action.erase_customer_data",
    label: "Hapus Data Pribadi Pelanggan (UU PDP)",
    description: "Menganonimkan data pribadi pelanggan atas permintaan subjek data. Tidak dapat dibatalkan.",
    parentModules: ["module.customers"],
  },
  {
    key: "action.adjust_points",
    label: "Koreksi Saldo Poin Pelanggan",
    description: "Menambah atau mengurangi Poin Dispo pelanggan secara manual dengan alasan tercatat.",
    parentModules: ["module.customers"],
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
  "action.manage_storefront_cms": ["module.storefront_cms"],
  "action.erase_customer_data": ["module.customers"],
  "action.adjust_points": ["module.customers"],
}

export type ToggleBadgeKind = "default" | "custom_on" | "custom_off" | "parent_off"

export type TeamAccessPresetMap = Record<InterdispoRole, Record<PermissionKey, boolean>>

export const SUPER_ADMIN_ROLE = "super_admin"

/** Builds a permission map with every key set to the given value. */
export function buildPermissionMap(value: boolean): Record<PermissionKey, boolean> {
  const map = {} as Record<PermissionKey, boolean>
  for (const mod of MODULE_DESCRIPTORS) map[mod.key] = value
  for (const action of SENSITIVE_ACTION_DESCRIPTORS) map[action.key] = value
  return map
}

/** Forces sensitive actions off when none of their parent modules is on. */
export function applyActionParents(
  permissions: Record<PermissionKey, boolean>
): Record<PermissionKey, boolean> {
  const next = { ...permissions }
  for (const [actionKey, parents] of Object.entries(ACTION_PARENTS)) {
    if (!parents.some((parent) => next[parent])) next[actionKey as SensitiveActionKey] = false
  }
  return next
}

export function countEnabledPermissions(permissions: Record<PermissionKey, boolean>): number {
  return Object.values(permissions).filter(Boolean).length
}

export const ACCOUNT_STATUS_META: Record<
  AdminAccountStatus,
  { label: string; tone: "success" | "warning" | "danger" }
> = {
  active: { label: "Aktif", tone: "success" },
  pending_activation: { label: "Menunggu Aktivasi", tone: "warning" },
  disabled: { label: "Nonaktif", tone: "danger" },
}

export type {
  AdminAccountState,
  AdminAccountStatus,
  AdminCredentialIssueResponse,
  InterdispoRole,
  ModulePermissionKey,
  PermissionKey,
  RbacAuditLogRecord,
  RbacRoleRecord,
  RbacUserRecord,
  SensitiveActionKey,
}

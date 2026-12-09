import { createElement, type ComponentType } from "react"
import type { ModulePermissionKey, PermissionKey } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { normalizeAdminPath } from "../../lib/admin-navigation"
import {
  BoxesIcon,
  LayoutTemplateIcon,
  PercentIcon,
  SettingsIcon,
  ShoppingCartIcon,
  TagIcon,
  UsersIcon,
} from "./sidebar-icons"

export interface NavLeaf {
  label: string
  href: string
  requiredPermission: ModulePermissionKey
  /** Sub-heading shown above this item when it differs from the previous item's section. */
  section?: string
}

export interface NavGroup {
  id: string
  label: string
  icon: ComponentType
  defaultOpen: boolean
  items: NavLeaf[]
  dividerBefore?: boolean
  autoExpandPrefix?: string
}

export const DASHBOARD_ITEM: NavLeaf = {
  label: "Dashboard",
  href: "/app/overview",
  requiredPermission: "module.dashboard",
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "pesanan",
    label: "Pesanan",
    icon: ShoppingCartIcon,
    defaultOpen: false,
    items: [
      { label: "Daftar Pesanan", href: "/app/orders", requiredPermission: "module.orders" },
      { label: "Draf Pesanan", href: "/app/draft-orders", requiredPermission: "module.orders" },
      { label: "Pengiriman & Resi", href: "/app/shipping", requiredPermission: "module.shipping" },
      { label: "Retur & Refund", href: "/app/returns", requiredPermission: "module.returns" },
    ],
  },
  {
    id: "produk",
    label: "Produk",
    icon: TagIcon,
    defaultOpen: false,
    items: [
      { label: "Semua Produk", href: "/app/catalog-products", requiredPermission: "module.products" },
      { label: "Kategori Produk", href: "/app/categories", requiredPermission: "module.products" },
      { label: "Koleksi Produk", href: "/app/collections", requiredPermission: "module.products" },
      { label: "Varian & Opsi Produk", href: "/app/product-options", requiredPermission: "module.products" },
      { label: "Master Izin Edar", href: "/app/master-akd", requiredPermission: "module.products" },
    ],
  },
  {
    id: "inventaris",
    label: "Inventaris",
    icon: BoxesIcon,
    defaultOpen: false,
    items: [
      { label: "Stok Gudang", href: "/app/inventory", requiredPermission: "module.inventory" },
      { label: "Reservasi Stok", href: "/app/reservations", requiredPermission: "module.inventory" },
      { label: "Stock Opname", href: "/app/opname", requiredPermission: "module.inventory" },
    ],
  },
  {
    id: "pelanggan",
    label: "Pelanggan",
    icon: UsersIcon,
    defaultOpen: false,
    items: [
      { label: "Daftar Pelanggan", href: "/app/interdispo-customers", requiredPermission: "module.customers" },
      { label: "Grup Pelanggan", href: "/app/customer-groups", requiredPermission: "module.customers" },
    ],
  },
  {
    id: "promosi",
    label: "Promosi & Harga",
    icon: PercentIcon,
    defaultOpen: false,
    items: [
      { label: "Promo & Voucher", href: "/app/promotions", requiredPermission: "module.promotions" },
      { label: "Kampanye & Hadiah", href: "/app/campaigns", requiredPermission: "module.promotions" },
      { label: "Daftar Harga", href: "/app/price-lists", requiredPermission: "module.promotions" },
    ],
  },
  {
    id: "cms",
    label: "Tampilan Toko",
    icon: LayoutTemplateIcon,
    defaultOpen: false,
    autoExpandPrefix: "/app/cms",
    items: [
      { label: "Ringkasan", href: "/app/settings/storefront", requiredPermission: "module.storefront_cms" },
      { section: "Beranda", label: "Baris Promo Atas", href: "/app/cms/top-utility-bar", requiredPermission: "module.storefront_cms" },
      { section: "Beranda", label: "Banner Utama", href: "/app/cms/hero-slider", requiredPermission: "module.storefront_cms" },
      { section: "Beranda", label: "Keunggulan Toko", href: "/app/cms/trust-pillars", requiredPermission: "module.storefront_cms" },
      { section: "Beranda", label: "Kategori Unggulan", href: "/app/cms/featured-categories", requiredPermission: "module.storefront_cms" },
      { section: "Beranda", label: "Promo & Penawaran", href: "/app/cms/best-deals", requiredPermission: "module.storefront_cms" },
      { section: "Beranda", label: "Produk Terlaris", href: "/app/cms/best-sellers", requiredPermission: "module.storefront_cms" },
      { section: "Beranda", label: "Etalase Kategori", href: "/app/cms/category-showcases", requiredPermission: "module.storefront_cms" },
      { section: "Halaman", label: "Blog & Artikel", href: "/app/cms/health-articles", requiredPermission: "module.storefront_cms" },
      { section: "Halaman", label: "Lokasi & Kontak", href: "/app/cms/store-location", requiredPermission: "module.storefront_cms" },
      { section: "Halaman", label: "Halaman Info", href: "/app/cms/static-pages", requiredPermission: "module.storefront_cms" },
      { section: "Kebijakan", label: "Syarat & Ketentuan", href: "/app/cms/syarat-ketentuan", requiredPermission: "module.storefront_cms" },
      { section: "Kebijakan", label: "Pengiriman & Pengembalian", href: "/app/cms/kebijakan-pengiriman", requiredPermission: "module.storefront_cms" },
      { section: "Kebijakan", label: "Kebijakan Privasi", href: "/app/cms/kebijakan-privasi", requiredPermission: "module.storefront_cms" },
      { section: "Identitas & SEO", label: "Identitas Toko, SEO & Footer", href: "/app/cms/store-settings", requiredPermission: "module.storefront_cms" },
    ],
  },
  {
    id: "pengaturan",
    label: "Pengaturan",
    icon: SettingsIcon,
    defaultOpen: false,
    dividerBefore: true,
    autoExpandPrefix: "/app/settings",
    items: [
      { label: "Pengaturan Toko", href: "/app/settings/store", requiredPermission: "module.store_settings" },
      { label: "Lokasi Gudang & Kurir", href: "/app/settings/locations", requiredPermission: "module.store_settings" },
      { label: "Pengaturan Label Pengiriman", href: "/app/settings/shipping-label", requiredPermission: "module.store_settings" },
      { label: "Metode Pembayaran", href: "/app/settings/payments", requiredPermission: "module.store_settings" },
      { label: "WhatsApp Gateway", href: "/app/settings/whatsapp", requiredPermission: "module.store_settings" },
      { label: "Tim & Hak Akses", href: "/app/settings/team-access", requiredPermission: "module.team_access" },
    ],
  },
]

export function renderGroupIcon(icon: ComponentType) {
  return createElement(icon)
}

export function isRouteActive(
  currentPath: string,
  targetHref: string
): boolean {
  const current = normalizeAdminPath(currentPath)
  const target = normalizeAdminPath(targetHref)
  return current === target || current.startsWith(`${target}/`)
}

export function matchesGroupPrefix(
  pathname: string,
  group: NavGroup
): boolean {
  if (!group.autoExpandPrefix) return false
  const normalized = normalizeAdminPath(pathname)
  return (
    normalized === group.autoExpandPrefix ||
    normalized.startsWith(`${group.autoExpandPrefix}/`)
  )
}

export function filterNavGroupsByAccess(
  groups: NavGroup[],
  can: (key: PermissionKey) => boolean
): NavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => can(item.requiredPermission)),
    }))
    .filter((group) => group.items.length > 0)
}

export function findActiveGroupId(
  pathname: string,
  groups: NavGroup[] = NAV_GROUPS
): string | null {
  const normalized = normalizeAdminPath(pathname)

  for (const group of groups) {
    const matchesChild = group.items.some((item) =>
      isRouteActive(normalized, item.href)
    )
    const matchesPrefix = matchesGroupPrefix(normalized, group)
    if (matchesChild || matchesPrefix) {
      return group.id
    }
  }

  return null
}

export function getInitialOpenGroups(
  pathname: string
): Record<string, boolean> {
  const activeGroupId = findActiveGroupId(pathname)
  const state: Record<string, boolean> = {}

  for (const group of NAV_GROUPS) {
    state[group.id] = group.id === activeGroupId
  }

  return state
}

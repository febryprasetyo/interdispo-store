import { createElement, type ComponentType } from "react"
import type { ModulePermissionKey, PermissionKey } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { normalizeAdminPath } from "../../lib/admin-navigation"
import {
  BoxesIcon,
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
      { label: "Draft Pesanan", href: "/app/draft-orders", requiredPermission: "module.orders" },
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
      { label: "Daftar Pelanggan", href: "/app/customers", requiredPermission: "module.customers" },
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
      { label: "Campaign & Free Gift", href: "/app/campaigns", requiredPermission: "module.promotions" },
      { label: "Daftar Harga", href: "/app/price-lists", requiredPermission: "module.promotions" },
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
      { label: "Metode Pembayaran", href: "/app/settings/payments", requiredPermission: "module.store_settings" },
      { label: "Konten Storefront", href: "/app/settings/storefront", requiredPermission: "module.store_settings" },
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

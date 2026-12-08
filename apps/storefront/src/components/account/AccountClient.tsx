"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { AlertTriangle, CheckCircle2, User, X } from "lucide-react"
import { useAuth, type UserAddress } from "@/context/AuthContext"
import { Breadcrumb, EmptyStateCard, ModalDialog } from "@/components/ui"
import type { AccountTab } from "./types"
import { AccountSidebar } from "./AccountSidebar"
import { AccountDashboardTab } from "./AccountDashboardTab"
import { OrderDetailView } from "./OrderDetailView"
import { OrdersHistoryTab } from "./OrdersHistoryTab"
import { ReturnsHistoryTab } from "./ReturnsHistoryTab"
import { PointsTab } from "./points/PointsTab"
import { AddressBookTab } from "./AddressBookTab"
import { AddressFormModal, type AddressFormValues } from "./AddressFormModal"
import { ProfileSettingsTab } from "./ProfileSettingsTab"
import { PasswordSettingsTab } from "./PasswordSettingsTab"
import { useStoreName } from "@/context/StoreSettingsContext"

const VALID_TABS: AccountTab[] = [
  "dashboard",
  "pesanan",
  "poin",
  "retur",
  "alamat",
  "profil",
  "password",
]

const TAB_LABELS: Record<AccountTab, string> = {
  dashboard: "Akun Saya",
  pesanan: "Pesanan",
  poin: "Poin Saya",
  retur: "Retur & Komplain",
  alamat: "Daftar Alamat",
  profil: "Profil",
  password: "Ubah Kata Sandi",
}

function parseAccountTab(raw: string | null): AccountTab {
  if (raw && (VALID_TABS as string[]).includes(raw)) {
    return raw as AccountTab
  }
  return "dashboard"
}

export function AccountClient() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const storeName = useStoreName()

  const {
    user,
    isAuthenticated,
    isLoading,
    orders,
    addresses,
    returnClaims,
    eligibleReturnOrders,
    logout,
    updateProfile,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    refreshAccountData,
  } = useAuth()

  const tabParam = searchParams.get("tab")
  const orderParam = searchParams.get("order")
  const claimedParam = Number(searchParams.get("claimed") || "0")

  const activeTab: AccountTab = orderParam ? "pesanan" : parseAccountTab(tabParam)
  const selectedOrderId = orderParam ? orderParam.trim() : null

  const [dismissedClaimedBanner, setDismissedClaimedBanner] = useState(false)
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null)
  const [accountErrorMsg, setAccountErrorMsg] = useState<string | null>(null)

  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(null)
  const [deletingAddress, setDeletingAddress] = useState<UserAddress | null>(null)
  const [isDeletingAddress, setIsDeletingAddress] = useState(false)
  const [settingDefaultAddressId, setSettingDefaultAddressId] = useState<string | null>(null)

  useEffect(() => {
    setDismissedClaimedBanner(false)
  }, [claimedParam])

  const updateUrlQuery = (nextTab: AccountTab, nextOrderId?: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("tab", nextTab)
    params.delete("claimed")
    if (nextOrderId) {
      params.set("order", nextOrderId)
    } else {
      params.delete("order")
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  async function handleUpdateProfile(data: {
    name: string
    email: string
    phone: string
  }): Promise<{ success: boolean; error?: string }> {
    setAccountErrorMsg(null)
    const res = await updateProfile(data)
    if (res.success) {
      setProfileSuccessMsg("Profil akun berhasil diperbarui.")
      setTimeout(() => setProfileSuccessMsg(null), 4000)
      return { success: true }
    }
    const err = res.error || "Gagal memperbarui profil."
    setAccountErrorMsg(err)
    return { success: false, error: err }
  }

  async function handleSaveAddress(
    values: AddressFormValues
  ): Promise<{ success: boolean; error?: string }> {
    setAccountErrorMsg(null)
    const res = editingAddress
      ? await updateAddress(editingAddress.id, values)
      : await addAddress(values)

    if (res.success) {
      setIsAddressModalOpen(false)
      setProfileSuccessMsg(
        editingAddress ? "Alamat pengiriman berhasil diperbarui." : "Alamat baru berhasil ditambahkan."
      )
      setTimeout(() => setProfileSuccessMsg(null), 4000)
      return { success: true }
    }
    const err = res.error || "Gagal menyimpan alamat."
    setAccountErrorMsg(err)
    return { success: false, error: err }
  }

  async function handleConfirmDeleteAddress() {
    if (!deletingAddress) return
    setIsDeletingAddress(true)
    setAccountErrorMsg(null)
    try {
      const res = await deleteAddress(deletingAddress.id)
      if (!res.success) {
        setAccountErrorMsg(res.error || "Gagal menghapus alamat.")
      } else {
        setDeletingAddress(null)
        setProfileSuccessMsg("Alamat pengiriman berhasil dihapus.")
        setTimeout(() => setProfileSuccessMsg(null), 4000)
      }
    } finally {
      setIsDeletingAddress(false)
    }
  }

  async function handleSetDefaultAddress(id: string) {
    setSettingDefaultAddressId(id)
    setAccountErrorMsg(null)
    try {
      const res = await setDefaultAddress(id)
      if (!res.success) {
        setAccountErrorMsg(res.error || "Gagal menetapkan alamat utama.")
      }
    } finally {
      setSettingDefaultAddressId(null)
    }
  }

  const returnsBadgeCount = useMemo(
    () => (returnClaims.length > 0 ? returnClaims.length : eligibleReturnOrders.length),
    [returnClaims.length, eligibleReturnOrders.length]
  )

  if (isLoading) {
    return (
      <div className="min-h-[500px] flex items-center justify-center">
        <p className="text-sm font-semibold text-slate-500">Memuat data akun...</p>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-[1536px] mx-auto px-4 py-16">
        <EmptyStateCard
          className="max-w-md mx-auto shadow-xs"
          icon={<User className="w-7 h-7" />}
          title={`Akses Akun ${storeName}`}
          description="Masuk atau daftar untuk memantau pesanan, menyimpan alamat pengiriman, dan mengumpulkan poin belanja."
          actions={
            <div className="w-full space-y-3">
              <Link
                href="/masuk"
                className="block w-full py-3 rounded-lg bg-[#014EA2] hover:bg-[#01244D] text-white text-sm font-bold transition-colors"
              >
                Masuk ke Akun
              </Link>
              <Link
                href="/daftar"
                className="block w-full py-3 rounded-lg bg-[#EEF5FC] hover:bg-[#DCEBFB] text-[#014EA2] text-sm font-bold transition-colors"
              >
                Daftar Akun Baru
              </Link>
            </div>
          }
        />
      </div>
    )
  }

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.displayId.toUpperCase() === selectedOrderId.toUpperCase())
    : undefined
  const currentCrumbLabel = selectedOrder
    ? `Pesanan ${selectedOrder.displayId}`
    : TAB_LABELS[activeTab]

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-140px)] py-6 sm:py-8">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumb
          className="mb-6"
          items={[
            { label: "Beranda", href: "/" },
            { label: "Akun", href: "/akun" },
            { label: currentCrumbLabel },
          ]}
        />

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <AccountSidebar
            user={user}
            activeTab={activeTab}
            hasSelectedOrder={Boolean(selectedOrder)}
            ordersCount={orders.length}
            returnsCount={returnsBadgeCount}
            addressesCount={addresses.length}
            onSelectTab={(tab) => updateUrlQuery(tab, null)}
            onLogout={async () => {
              await logout()
              router.push("/")
            }}
          />

          <main className="flex-1 min-w-0 w-full">
            {claimedParam > 0 && !dismissedClaimedBanner && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {claimedParam} riwayat pesanan sebelumnya dengan email Anda telah dihubungkan ke akun ini.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedClaimedBanner(true)}
                  aria-label="Tutup pemberitahuan"
                  className="text-emerald-700 hover:text-emerald-900 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {accountErrorMsg && (
              <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {accountErrorMsg}
              </div>
            )}
            {profileSuccessMsg && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{profileSuccessMsg}</span>
              </div>
            )}

            {selectedOrder ? (
              <OrderDetailView
                order={selectedOrder}
                defaultContact={user.email || user.phone}
                onBack={() => updateUrlQuery("pesanan", null)}
              />
            ) : activeTab === "dashboard" ? (
              <AccountDashboardTab
                user={user}
                orders={orders}
                onViewAllOrders={() => updateUrlQuery("pesanan", null)}
                onSelectOrder={(displayId) => updateUrlQuery("pesanan", displayId)}
                onSelectTab={(tab) => updateUrlQuery(tab, null)}
              />
            ) : activeTab === "pesanan" ? (
              <OrdersHistoryTab
                orders={orders}
                onSelectOrder={(displayId) => updateUrlQuery("pesanan", displayId)}
              />
            ) : activeTab === "poin" ? (
              <PointsTab />
            ) : activeTab === "retur" ? (
              <ReturnsHistoryTab
                returnClaims={returnClaims}
                eligibleReturnOrders={eligibleReturnOrders}
                defaultContact={user.email || user.phone}
                onClaimSubmitted={refreshAccountData}
                onSelectOrder={(displayId) => updateUrlQuery("pesanan", displayId)}
              />
            ) : activeTab === "alamat" ? (
              <AddressBookTab
                addresses={addresses}
                settingDefaultId={settingDefaultAddressId}
                onAddNew={() => {
                  setEditingAddress(null)
                  setIsAddressModalOpen(true)
                }}
                onEdit={(addr) => {
                  setEditingAddress(addr)
                  setIsAddressModalOpen(true)
                }}
                onDelete={(addr) => setDeletingAddress(addr)}
                onSetDefault={handleSetDefaultAddress}
              />
            ) : activeTab === "profil" ? (
              <ProfileSettingsTab
                user={user}
                onUpdateProfile={handleUpdateProfile}
              />
            ) : (
              <PasswordSettingsTab />
            )}
          </main>
        </div>
      </div>

      <AddressFormModal
        open={isAddressModalOpen}
        editingAddress={editingAddress}
        defaultRecipientName={user.name}
        defaultPhone={user.phone}
        defaultIsPrimary={addresses.length === 0}
        onClose={() => setIsAddressModalOpen(false)}
        onSubmit={handleSaveAddress}
      />

      <ModalDialog
        open={Boolean(deletingAddress)}
        onClose={() => !isDeletingAddress && setDeletingAddress(null)}
        title="Hapus Alamat Pengiriman"
        icon={<AlertTriangle className="w-5 h-5 text-amber-300" />}
        maxWidthClassName="max-w-md"
        footer={
          <>
            <button
              type="button"
              disabled={isDeletingAddress}
              onClick={() => setDeletingAddress(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isDeletingAddress}
              onClick={() => void handleConfirmDeleteAddress()}
              className="px-4 py-2 rounded-lg bg-[#DD0E1A] hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {isDeletingAddress ? "Menghapus..." : "Ya, Hapus Alamat"}
            </button>
          </>
        }
      >
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          Apakah Anda yakin ingin menghapus alamat{" "}
          <span className="font-bold text-[#01244D]">
            {deletingAddress?.label}
          </span>{" "}
          atas nama{" "}
          <span className="font-semibold">{deletingAddress?.recipientName}</span>?
          Tindakan ini tidak dapat dibatalkan.
        </p>
      </ModalDialog>
    </div>
  )
}

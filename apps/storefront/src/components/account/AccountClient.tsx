"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckCircle2, User } from "lucide-react"
import { useAuth, type UserAddress } from "@/context/AuthContext"
import { Breadcrumb, EmptyStateCard } from "@/components/ui"
import type { AccountTab } from "./types"
import { AccountSidebar } from "./AccountSidebar"
import { AccountDashboardTab } from "./AccountDashboardTab"
import { OrderDetailView } from "./OrderDetailView"
import { OrdersHistoryTab } from "./OrdersHistoryTab"
import { AddressBookTab } from "./AddressBookTab"
import { AddressFormModal, type AddressFormValues } from "./AddressFormModal"
import { ProfileSettingsTab } from "./ProfileSettingsTab"
import { PasswordSettingsTab } from "./PasswordSettingsTab"
import { useStoreName } from "@/context/StoreSettingsContext"

const TAB_LABELS: Record<AccountTab, string> = {
  dashboard: "Akun Saya",
  pesanan: "Pesanan",
  alamat: "Daftar Alamat",
  profil: "Profil",
  password: "Ubah Kata Sandi",
}

export function AccountClient() {
  const router = useRouter()
  const storeName = useStoreName()
  const {
    user,
    isAuthenticated,
    isLoading,
    orders,
    addresses,
    logout,
    updateProfile,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
  } = useAuth()

  const [activeTab, setActiveTab] = useState<AccountTab>("dashboard")
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null)
  const [accountErrorMsg, setAccountErrorMsg] = useState<string | null>(null)

  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(null)

  async function handleUpdateProfile(data: { name: string; email: string; phone: string }) {
    setAccountErrorMsg(null)
    const res = await updateProfile(data)
    if (res.success) {
      setProfileSuccessMsg("Profil akun berhasil diperbarui.")
      setTimeout(() => setProfileSuccessMsg(null), 4000)
    } else {
      setAccountErrorMsg(res.error || "Gagal memperbarui profil.")
    }
  }

  async function handleSaveAddress(values: AddressFormValues) {
    setAccountErrorMsg(null)
    const res = editingAddress
      ? await updateAddress(editingAddress.id, values)
      : await addAddress(values)

    if (res.success) {
      setIsAddressModalOpen(false)
    } else {
      setAccountErrorMsg(res.error || "Gagal menyimpan alamat.")
    }
  }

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

  const selectedOrder = orders.find((o) => o.displayId === selectedOrderId)
  const currentCrumbLabel = selectedOrderId
    ? `Pesanan ${selectedOrderId}`
    : TAB_LABELS[activeTab]

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-140px)] py-6 sm:py-8">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumb
          className="mb-6"
          items={[
            { label: "Home", href: "/" },
            { label: "Akun", href: "/akun" },
            { label: currentCrumbLabel },
          ]}
        />

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <AccountSidebar
            user={user}
            activeTab={activeTab}
            hasSelectedOrder={Boolean(selectedOrderId)}
            onSelectTab={(tab) => {
              setSelectedOrderId(null)
              setActiveTab(tab)
            }}
            onLogout={async () => {
              await logout()
              router.push("/")
            }}
          />

          <main className="flex-1 min-w-0 w-full">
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

            {selectedOrderId && selectedOrder ? (
              <OrderDetailView
                order={selectedOrder}
                onBack={() => setSelectedOrderId(null)}
              />
            ) : activeTab === "dashboard" ? (
              <AccountDashboardTab
                user={user}
                orders={orders}
                onViewAllOrders={() => setActiveTab("pesanan")}
                onSelectOrder={(displayId) => setSelectedOrderId(displayId)}
              />
            ) : activeTab === "pesanan" ? (
              <OrdersHistoryTab
                orders={orders}
                onSelectOrder={(displayId) => setSelectedOrderId(displayId)}
              />
            ) : activeTab === "alamat" ? (
              <AddressBookTab
                addresses={addresses}
                onAddNew={() => {
                  setEditingAddress(null)
                  setIsAddressModalOpen(true)
                }}
                onEdit={(addr) => {
                  setEditingAddress(addr)
                  setIsAddressModalOpen(true)
                }}
                onDelete={deleteAddress}
                onSetDefault={setDefaultAddress}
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
    </div>
  )
}

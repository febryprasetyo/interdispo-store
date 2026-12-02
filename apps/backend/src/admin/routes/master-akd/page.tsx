import "../../styles/interdispo-admin.css"
import { MasterAkdFormModal } from "../../components/master-akd/master-akd-form-modal"
import { MasterAkdTable } from "../../components/master-akd/master-akd-table"
import { useMasterAkd } from "../../components/master-akd/use-master-akd"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowPath,
  ConfirmDeleteModal,
  DocumentText,
  Plus,
  ShieldCheck,
} from "../../components/ui"
import { useAdminAccess } from "../../lib/admin-access"

function MasterAkdContent() {
  const { can } = useAdminAccess()
  const canManageMasterAkd = can("action.manage_master_akd")
  const {
    items,
    filteredItems,
    stats,
    loading,
    error,
    notice,
    setNotice,
    searchQuery,
    setSearchQuery,
    jenisFilter,
    setJenisFilter,
    statusFilter,
    setStatusFilter,
    modalOpen,
    editingItem,
    form,
    setForm,
    formError,
    saving,
    deleteTarget,
    setDeleteTarget,
    deleting,
    loadItems,
    openCreateModal,
    openEditModal,
    closeModal,
    handleNomorIzinChange,
    handleSubmit,
    handleConfirmDelete,
  } = useMasterAkd()

  const kpiItems = [
    {
      label: "Total Nomor Izin",
      value: stats.total,
      sub: "Terdaftar pada basis data master",
      accent: "var(--id-primary)",
      icon: <DocumentText className="w-4 h-4" />,
    },
    {
      label: "Izin Dalam Negeri (AKD)",
      value: stats.akd,
      sub: "Alat kesehatan produksi dalam negeri",
      accent: "var(--id-teal)",
      icon: <DocumentText className="w-4 h-4" />,
    },
    {
      label: "Izin Luar Negeri (AKL)",
      value: stats.akl,
      sub: "Alat kesehatan impor teregistrasi",
      accent: "var(--id-primary)",
      icon: <DocumentText className="w-4 h-4" />,
    },
    {
      label: "Status Aktif",
      value: stats.active,
      sub:
        stats.total > 0
          ? `${stats.total - stats.active} izin berstatus nonaktif`
          : "Siap dipilih pada form produk",
      accent: "var(--id-teal)",
      icon: <DocumentText className="w-4 h-4" />,
    },
  ]

  return (
    <div className="w-full flex flex-col gap-y-5">
      <AdminPageHeader
        badge="Legalitas & Kepatuhan Kemenkes RI"
        badgeIcon={<ShieldCheck className="w-4 h-4" />}
        title="Master Izin Edar (AKD/AKL)"
        subtitle="Kelola daftar nomor izin edar Kemenkes RI (AKD & AKL) sebagai referensi terpusat untuk seluruh katalog produk Anda."
        actions={
          <>
            <button
              type="button"
              onClick={() => void loadItems()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.16)",
                border: "1px solid rgba(255, 255, 255, 0.28)",
                color: "#ffffff",
              }}
            >
              <ArrowPath className="w-3.5 h-3.5" />
              Muat Ulang
            </button>
            <button
              type="button"
              disabled={!canManageMasterAkd}
              title={
                !canManageMasterAkd
                  ? "Perlu izin “Kelola Master Izin Edar AKD/AKL”"
                  : undefined
              }
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "#ffffff",
                color: "#01244d",
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Nomor Izin</span>
            </button>
          </>
        }
      />

      {notice ? (
        <AdminFeedbackBanner
          type={notice.type}
          message={notice.text}
          onClose={() => setNotice(null)}
        />
      ) : null}

      <AdminKpiStrip items={kpiItems} loading={loading} />

      <MasterAkdTable
        items={items}
        filteredItems={filteredItems}
        loading={loading}
        error={error}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        jenisFilter={jenisFilter}
        onJenisFilterChange={setJenisFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onRetry={() => void loadItems()}
        onEdit={openEditModal}
        onDelete={setDeleteTarget}
        canManageMasterAkd={canManageMasterAkd}
      />

      <MasterAkdFormModal
        open={modalOpen}
        editingItem={editingItem}
        form={form}
        formError={formError}
        saving={saving}
        onClose={closeModal}
        onChangeForm={setForm}
        onNomorIzinChange={handleNomorIzinChange}
        onSubmit={handleSubmit}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Hapus Nomor Izin Edar?"
        confirmLabel="Ya, Hapus Data"
        description={
          deleteTarget ? (
            <>
              Data izin{" "}
              <strong className="font-mono">{deleteTarget.nomor_izin}</strong> (
              {deleteTarget.nama_produk}) akan dihapus dari Master Izin Edar. Produk
              yang sudah tersimpan tidak akan ikut terhapus.
            </>
          ) : null
        }
      />
    </div>
  )
}

export default function MasterAkdPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.products">
      <MasterAkdContent />
    </RoutePermissionGuard>
  )
}

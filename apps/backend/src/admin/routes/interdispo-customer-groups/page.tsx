import { Button } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { CustomerGroupListPanel } from "../../components/customer-groups/CustomerGroupListPanel"
import {
  CreateEditCustomerGroupModal,
  DeleteCustomerGroupModal,
} from "../../components/customer-groups/CustomerGroupModals"
import type {
  CustomerGroupMutationInput,
  CustomerGroupRecord,
} from "../../components/customer-groups/types"
import { useCustomerGroups } from "../../components/customer-groups/use-customer-groups"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminActionMenu,
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  ArrowPath,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  ClockSolid,
  Plus,
  Tag,
  Users,
} from "../../components/ui"
import { navigateAdmin } from "../../lib/admin-navigation"
import "../../styles/interdispo-admin.css"

const PAGE_LIMIT = 20

function InterdispoCustomerGroupsContent() {
  const {
    groups,
    total,
    offset,
    limit,
    searchQuery,
    loading,
    saving,
    error,
    kpi,
    setOffset,
    setSearchQuery,
    clearError,
    refresh,
    createGroup,
    updateGroup,
    deleteGroup,
  } = useCustomerGroups(PAGE_LIMIT)

  const [formOpen, setFormOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState<CustomerGroupRecord | null>(null)
  const [deletingGroup, setDeletingGroup] = useState<CustomerGroupRecord | null>(null)

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Total Grup",
        value: kpi.totalGroups,
        sub: "Segmen pelanggan terdaftar",
        icon: <Tag className="w-4 h-4" />,
      },
      {
        label: "Total Anggota",
        value: kpi.totalMembers,
        sub: "Akumulasi anggota di halaman ini",
        icon: <Users className="w-4 h-4" />,
      },
      {
        label: "Grup Beranggota",
        value: kpi.activeGroups,
        sub: "Memiliki minimal 1 pelanggan",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Grup Kosong",
        value: kpi.emptyGroups,
        sub: "Belum memiliki anggota",
        icon: <ClockSolid className="w-4 h-4" />,
      },
    ],
    [kpi]
  )

  const handleOpenCreate = () => {
    setEditingGroup(null)
    setFormOpen(true)
  }

  const handleOpenEdit = (group: CustomerGroupRecord) => {
    setEditingGroup(group)
    setFormOpen(true)
  }

  const handleSubmitForm = async (input: CustomerGroupMutationInput) => {
    const result = editingGroup
      ? await updateGroup(editingGroup.id, input)
      : await createGroup(input)
    if (result) {
      setFormOpen(false)
      setEditingGroup(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingGroup) return
    const ok = await deleteGroup(deletingGroup)
    if (ok) {
      setDeletingGroup(null)
    }
  }

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title="Grup Pelanggan"
        subtitle="Kelompokkan pelanggan berdasarkan instansi medis, segmen grosir, atau kelayakan promo dan daftar harga."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="small"
              isLoading={loading}
              onClick={() => void refresh()}
            >
              <ArrowPath className="w-4 h-4" />
              Muat Ulang
            </Button>
            <Button variant="primary" size="small" onClick={handleOpenCreate}>
              <Plus className="w-4 h-4" />
              Buat Grup
            </Button>
            <AdminActionMenu
              ariaLabel="Aksi lainnya grup pelanggan"
              groups={[
                {
                  actions: [
                    {
                      label: "Buka Tampilan Lanjutan",
                      icon: <ArrowUpRightOnBox className="w-4 h-4" />,
                      onClick: () => navigateAdmin("/app/customer-groups"),
                    },
                  ],
                },
              ]}
            />
          </div>
        }
      />

      {error ? (
        <AdminFeedbackBanner type="error" message={error} onClose={clearError} />
      ) : null}

      <AdminKpiStrip
        items={kpiItems}
        loading={loading && groups.length === 0}
        columns={4}
      />

      <CustomerGroupListPanel
        groups={groups}
        total={total}
        offset={offset}
        limit={limit}
        loading={loading}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOffsetChange={setOffset}
        onCreateGroup={handleOpenCreate}
        onEditGroup={handleOpenEdit}
        onDeleteGroup={(group) => setDeletingGroup(group)}
      />

      <CreateEditCustomerGroupModal
        open={formOpen}
        group={editingGroup}
        saving={saving}
        onClose={() => {
          setFormOpen(false)
          setEditingGroup(null)
        }}
        onSubmit={handleSubmitForm}
      />

      <DeleteCustomerGroupModal
        open={Boolean(deletingGroup)}
        group={deletingGroup}
        saving={saving}
        onClose={() => setDeletingGroup(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}

export default function InterdispoCustomerGroupsPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.customers">
      <InterdispoCustomerGroupsContent />
    </RoutePermissionGuard>
  )
}

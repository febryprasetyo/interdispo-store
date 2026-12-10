import { Button } from "@medusajs/ui"
import { useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import { CustomerGroupDetailSections } from "../../../components/customer-groups/CustomerGroupDetailSections"
import {
  AddGroupMembersModal,
  DeleteCustomerGroupModal,
} from "../../../components/customer-groups/CustomerGroupModals"
import {
  formatMemberName,
  getGroupDescription,
  type CustomerGroupMember,
} from "../../../components/customer-groups/types"
import { useCustomerGroupDetail } from "../../../components/customer-groups/use-customer-groups"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminActionMenu,
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  ArrowLeft,
  ArrowUpRightOnBox,
  CheckCircleSolid,
  ClockSolid,
  Plus,
  Tag,
  Trash,
  Users,
} from "../../../components/ui"
import { navigateAdmin } from "../../../lib/admin-navigation"
import "../../../styles/interdispo-admin.css"

function CustomerGroupDetailContent({ groupId }: { groupId: string }) {
  const {
    group,
    loading,
    saving,
    error,
    clearError,
    updateGroup,
    addMembers,
    removeMember,
    deleteGroup,
  } = useCustomerGroupDetail(groupId)

  const [addMembersOpen, setAddMembersOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const members = useMemo(
    () => (Array.isArray(group?.customers) ? group.customers : []),
    [group]
  )

  const existingMemberIds = useMemo(
    () => members.map((member) => member.id),
    [members]
  )

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const memberAccountCount = members.filter((m) => Boolean(m.has_account)).length
    const guestCount = members.length - memberAccountCount
    return [
      {
        label: "Total Anggota",
        value: members.length,
        sub: "Pelanggan tergabung di grup",
        icon: <Users className="w-4 h-4" />,
      },
      {
        label: "Member Terdaftar",
        value: memberAccountCount,
        sub: "Memiliki akun login toko",
        icon: <CheckCircleSolid className="w-4 h-4" />,
      },
      {
        label: "Pembeli Guest",
        value: guestCount,
        sub: "Checkout tanpa akun",
        icon: <ClockSolid className="w-4 h-4" />,
      },
      {
        label: "Status Grup",
        value: members.length > 0 ? "Beranggota" : "Kosong",
        sub: members.length > 0 ? "Siap dipakai promo & harga" : "Belum ada pelanggan",
        icon: <Tag className="w-4 h-4" />,
      },
    ]
  }, [members])

  const handleAddMembers = async (customerIds: string[]) => {
    const ok = await addMembers(customerIds)
    if (ok) {
      setAddMembersOpen(false)
    }
  }

  const handleRemoveMember = (member: CustomerGroupMember) => {
    void removeMember(member.id, formatMemberName(member))
  }

  const handleConfirmDelete = async () => {
    const ok = await deleteGroup()
    if (ok) {
      setDeleteOpen(false)
      navigateAdmin("/app/interdispo-customer-groups")
    }
  }

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title={group ? group.name : "Detail Grup Pelanggan"}
        subtitle={
          group
            ? getGroupDescription(group) || `ID Grup: ${group.id}`
            : "Memuat informasi grup pelanggan..."
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="transparent"
              size="small"
              onClick={() => navigateAdmin("/app/interdispo-customer-groups")}
            >
              <ArrowLeft className="w-4 h-4" />
              Grup Pelanggan
            </Button>
            {group ? (
              <>
                <Button
                  variant="secondary"
                  size="small"
                  disabled={saving}
                  onClick={() => setAddMembersOpen(true)}
                >
                  <Plus className="w-4 h-4" />
                  Tambah Anggota
                </Button>
                <AdminActionMenu
                  ariaLabel="Aksi grup pelanggan"
                  groups={[
                    {
                      actions: [
                        {
                          label: "Buka Tampilan Lanjutan",
                          icon: <ArrowUpRightOnBox className="w-4 h-4" />,
                          onClick: () =>
                            navigateAdmin(
                              `/app/customer-groups/${encodeURIComponent(group.id)}`
                            ),
                        },
                      ],
                    },
                    {
                      actions: [
                        {
                          label: "Hapus Grup",
                          icon: <Trash className="w-4 h-4" />,
                          danger: true,
                          onClick: () => setDeleteOpen(true),
                        },
                      ],
                    },
                  ]}
                />
              </>
            ) : null}
          </div>
        }
      />

      {error ? (
        <AdminFeedbackBanner type="error" message={error} onClose={clearError} />
      ) : null}

      {loading && !group ? (
        <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6 flex flex-col gap-3">
          <AdminSkeleton height={24} width="35%" />
          <AdminSkeleton height={16} width="65%" />
          <AdminSkeleton height={16} width="50%" />
        </div>
      ) : group ? (
        <>
          <AdminKpiStrip items={kpiItems} columns={4} />
          <CustomerGroupDetailSections
            group={group}
            saving={saving}
            onOpenAddMembers={() => setAddMembersOpen(true)}
            onRemoveMember={handleRemoveMember}
            onUpdateGroup={async (input) => {
              await updateGroup(input)
            }}
          />
        </>
      ) : null}

      {group ? (
        <>
          <AddGroupMembersModal
            open={addMembersOpen}
            groupName={group.name}
            existingMemberIds={existingMemberIds}
            saving={saving}
            onClose={() => setAddMembersOpen(false)}
            onConfirm={handleAddMembers}
          />
          <DeleteCustomerGroupModal
            open={deleteOpen}
            group={group}
            saving={saving}
            onClose={() => setDeleteOpen(false)}
            onConfirm={handleConfirmDelete}
          />
        </>
      ) : null}
    </div>
  )
}

export default function InterdispoCustomerGroupDetailPage() {
  const params = useParams<{ id?: string }>()
  const fallbackId =
    typeof window !== "undefined"
      ? window.location.pathname.split("/").filter(Boolean).pop() ?? ""
      : ""
  const groupId = params.id || fallbackId

  return (
    <RoutePermissionGuard requiredPermission="module.customers">
      <CustomerGroupDetailContent groupId={groupId} />
    </RoutePermissionGuard>
  )
}

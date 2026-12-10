import { Button, Copy, Input, Label, Textarea } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { navigateAdmin } from "../../lib/admin-navigation"
import { formatDateTimeId } from "../../lib/format"
import {
  AdminActionMenu,
  AdminDataTable,
  type AdminDataColumn,
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPanel,
  AdminStatusBadge,
  Eye,
  Plus,
  Trash,
  Users,
} from "../ui"
import {
  formatMemberName,
  getGroupDescription,
  type CustomerGroupMember,
  type CustomerGroupMutationInput,
  type CustomerGroupRecord,
} from "./types"

export interface CustomerGroupDetailSectionsProps {
  group: CustomerGroupRecord
  saving: boolean
  onOpenAddMembers: () => void
  onRemoveMember: (member: CustomerGroupMember) => void
  onUpdateGroup: (input: CustomerGroupMutationInput) => Promise<void>
}

export function CustomerGroupDetailSections({
  group,
  saving,
  onOpenAddMembers,
  onRemoveMember,
  onUpdateGroup,
}: CustomerGroupDetailSectionsProps) {
  const [memberSearch, setMemberSearch] = useState("")
  const [editName, setEditName] = useState(group.name)
  const [editDesc, setEditDesc] = useState(getGroupDescription(group))
  const [nameError, setNameError] = useState<string | null>(null)

  useEffect(() => {
    setEditName(group.name)
    setEditDesc(getGroupDescription(group))
    setNameError(null)
  }, [group])

  const members = useMemo(
    () => (Array.isArray(group.customers) ? group.customers : []),
    [group.customers]
  )

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase()
    if (!q) return members
    return members.filter((m) => {
      const name = formatMemberName(m).toLowerCase()
      const email = (m.email ?? "").toLowerCase()
      const phone = (m.phone ?? "").toLowerCase()
      return name.includes(q) || email.includes(q) || phone.includes(q)
    })
  }, [members, memberSearch])

  const isDirty =
    editName.trim() !== group.name || editDesc.trim() !== getGroupDescription(group)

  const handleSaveInfo = async () => {
    const trimmedName = editName.trim()
    if (!trimmedName) {
      setNameError("Nama grup tidak boleh kosong.")
      return
    }
    setNameError(null)
    const nextMetadata: Record<string, unknown> = {
      ...(group.metadata && typeof group.metadata === "object" ? group.metadata : {}),
    }
    const trimmedDesc = editDesc.trim()
    if (trimmedDesc) {
      nextMetadata.description = trimmedDesc
    } else {
      delete nextMetadata.description
    }
    await onUpdateGroup({
      name: trimmedName,
      metadata: Object.keys(nextMetadata).length > 0 ? nextMetadata : null,
    })
  }

  const memberColumns: AdminDataColumn<CustomerGroupMember>[] = [
    {
      key: "name",
      header: "Pelanggan",
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-semibold text-ui-fg-base">
            {formatMemberName(row)}
          </span>
          <span className="text-xs text-ui-fg-subtle">{row.email || row.id}</span>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Telepon",
      render: (row) => (
        <span className="text-xs text-ui-fg-base">{row.phone || "—"}</span>
      ),
    },
    {
      key: "has_account",
      header: "Segmen",
      render: (row) => (
        <AdminStatusBadge
          tone={row.has_account ? "success" : "neutral"}
          label={row.has_account ? "Member" : "Guest"}
        />
      ),
    },
    {
      key: "actions",
      header: "",
      width: 48,
      align: "right",
      render: (row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <AdminActionMenu
            ariaLabel={`Aksi anggota ${formatMemberName(row)}`}
            groups={[
              {
                actions: [
                  {
                    label: "Lihat Profil Pelanggan",
                    icon: <Eye className="w-4 h-4" />,
                    onClick: () =>
                      navigateAdmin(
                        `/app/interdispo-customers/${encodeURIComponent(row.id)}`
                      ),
                  },
                ],
              },
              {
                actions: [
                  {
                    label: "Keluarkan dari Grup",
                    icon: <Trash className="w-4 h-4" />,
                    danger: true,
                    disabled: saving,
                    onClick: () => onRemoveMember(row),
                  },
                ],
              },
            ]}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
      <div className="lg:col-span-2">
        <AdminPanel
          title="Daftar Anggota Pelanggan"
          description="Pelanggan yang tergabung dalam grup ini dan berhak atas segmen atau promosi terkait."
          padding="flush"
          actions={
            <Button
              variant="primary"
              size="small"
              disabled={saving}
              onClick={onOpenAddMembers}
            >
              <Plus className="w-4 h-4" />
              Tambah Anggota
            </Button>
          }
        >
          <AdminFilterToolbar
            search={{
              value: memberSearch,
              onChange: setMemberSearch,
              placeholder: "Cari anggota di grup ini...",
            }}
          />

          <AdminDataTable
            columns={memberColumns}
            rows={filteredMembers}
            getRowId={(row) => row.id}
            onRowClick={(row) =>
              navigateAdmin(`/app/interdispo-customers/${encodeURIComponent(row.id)}`)
            }
            empty={
              <AdminEmptyState
                icon={<Users className="w-5 h-5" />}
                title={
                  memberSearch.trim()
                    ? "Anggota tidak ditemukan"
                    : "Belum ada anggota di grup ini"
                }
                description={
                  memberSearch.trim()
                    ? "Ubah kata kunci pencarian untuk melihat anggota lainnya."
                    : "Tambahkan pelanggan ke grup ini agar dapat digunakan untuk promosi dan daftar harga khusus."
                }
                action={
                  !memberSearch.trim() ? (
                    <Button
                      variant="secondary"
                      size="small"
                      disabled={saving}
                      onClick={onOpenAddMembers}
                    >
                      <Plus className="w-4 h-4" />
                      Tambah Anggota
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        </AdminPanel>
      </div>

      <div className="flex flex-col gap-5">
        <AdminPanel
          title="Informasi & Edit Grup"
          description="Perbarui nama grup dan catatan internal untuk tim operasional."
          bodyClassName="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="detail-group-name" size="small" weight="plus">
              Nama Grup <span className="text-[var(--id-danger)]">*</span>
            </Label>
            <Input
              id="detail-group-name"
              size="small"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              disabled={saving}
            />
            {nameError ? (
              <span className="text-xs text-[var(--id-danger)]">{nameError}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="detail-group-desc" size="small" weight="plus">
              Deskripsi / Catatan Internal
            </Label>
            <Textarea
              id="detail-group-desc"
              rows={3}
              placeholder="Catatan segmen atau ketentuan khusus grup..."
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="flex justify-end">
            <Button
              variant="primary"
              size="small"
              isLoading={saving}
              disabled={!isDirty}
              onClick={() => void handleSaveInfo()}
            >
              Simpan Perubahan
            </Button>
          </div>

          <div className="border-t border-ui-border-base pt-3 flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ui-fg-muted">ID Grup</span>
              <div className="flex items-center gap-1 min-w-0">
                <span className="truncate font-mono text-ui-fg-base">{group.id}</span>
                <Copy content={group.id} variant="mini" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ui-fg-muted">Dibuat</span>
              <span className="text-ui-fg-base">
                {formatDateTimeId(group.created_at ?? null)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-ui-fg-muted">Diperbarui</span>
              <span className="text-ui-fg-base">
                {formatDateTimeId(group.updated_at ?? null)}
              </span>
            </div>
          </div>
        </AdminPanel>
      </div>
    </div>
  )
}

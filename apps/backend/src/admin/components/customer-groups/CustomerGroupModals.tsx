import { Button, Checkbox, Input, Label, Textarea } from "@medusajs/ui"
import { useEffect, useState } from "react"
import {
  AdminEmptyState,
  AdminModal,
  AdminSkeleton,
  AdminStatusBadge,
  ConfirmDeleteModal,
  Users,
} from "../ui"
import { searchCustomersForGroupApi } from "./customer-group-api"
import {
  getGroupDescription,
  type CustomerGroupMutationInput,
  type CustomerGroupRecord,
  type CustomerSearchCandidate,
} from "./types"

export interface CreateEditCustomerGroupModalProps {
  open: boolean
  group: CustomerGroupRecord | null
  saving: boolean
  onClose: () => void
  onSubmit: (input: CustomerGroupMutationInput) => Promise<void>
}

export function CreateEditCustomerGroupModal({
  open,
  group,
  saving,
  onClose,
  onSubmit,
}: CreateEditCustomerGroupModalProps) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(group?.name ?? "")
    setDescription(getGroupDescription(group))
    setFormError(null)
  }, [open, group])

  const handleSubmit = async () => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      setFormError("Nama grup pelanggan wajib diisi.")
      return
    }
    setFormError(null)
    const nextMetadata: Record<string, unknown> = {
      ...(group?.metadata && typeof group.metadata === "object" ? group.metadata : {}),
    }
    const trimmedDesc = description.trim()
    if (trimmedDesc) {
      nextMetadata.description = trimmedDesc
    } else {
      delete nextMetadata.description
    }
    await onSubmit({
      name: trimmedName,
      metadata: Object.keys(nextMetadata).length > 0 ? nextMetadata : null,
    })
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="md"
      title={group ? "Edit Grup Pelanggan" : "Buat Grup Pelanggan Baru"}
      subtitle="Kelompokkan pelanggan berdasarkan instansi, segmen pembelian, atau skema harga khusus."
      footer={
        <>
          <Button variant="secondary" size="small" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="small"
            isLoading={saving}
            onClick={() => void handleSubmit()}
          >
            {group ? "Simpan Perubahan" : "Buat Grup"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="customer-group-name" size="small" weight="plus">
            Nama Grup <span className="text-[var(--id-danger)]">*</span>
          </Label>
          <Input
            id="customer-group-name"
            size="small"
            placeholder="Contoh: Rumah Sakit Swasta, Klinik Mitra, VIP Grosir"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={saving}
          />
          {formError ? (
            <span className="text-xs text-[var(--id-danger)]">{formError}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="customer-group-description" size="small" weight="plus">
            Deskripsi / Catatan Internal (Opsional)
          </Label>
          <Textarea
            id="customer-group-description"
            rows={3}
            placeholder="Catatan kriteria anggota grup atau ketentuan promo yang berlaku..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={saving}
          />
        </div>
      </div>
    </AdminModal>
  )
}

export interface DeleteCustomerGroupModalProps {
  open: boolean
  group: CustomerGroupRecord | null
  saving: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}

export function DeleteCustomerGroupModal({
  open,
  group,
  saving,
  onClose,
  onConfirm,
}: DeleteCustomerGroupModalProps) {
  return (
    <ConfirmDeleteModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={saving}
      title="Hapus Grup Pelanggan?"
      confirmLabel="Ya, Hapus Grup"
      description={
        <span>
          Grup <strong className="text-ui-fg-base">{group?.name ?? ""}</strong> akan
          dihapus permanen. Akun pelanggan yang tergabung di dalamnya tidak akan ikut
          terhapus.
        </span>
      }
    />
  )
}

export interface AddGroupMembersModalProps {
  open: boolean
  groupName: string
  existingMemberIds: string[]
  saving: boolean
  onClose: () => void
  onConfirm: (customerIds: string[]) => Promise<void>
}

export function AddGroupMembersModal({
  open,
  groupName,
  existingMemberIds,
  saving,
  onClose,
  onConfirm,
}: AddGroupMembersModalProps) {
  const [query, setQuery] = useState("")
  const [candidates, setCandidates] = useState<CustomerSearchCandidate[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setQuery("")
    setSelectedIds([])
    setSearchError(null)
  }, [open])

  useEffect(() => {
    if (!open) return
    let active = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setSearchError(null)
      try {
        const list = await searchCustomersForGroupApi(query, 30)
        if (active) setCandidates(list)
      } catch (err) {
        if (active) {
          setSearchError(
            err instanceof Error ? err.message : "Gagal memuat daftar pelanggan."
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 250)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [open, query])

  const existingSet = new Set(existingMemberIds)
  const selectedSet = new Set(selectedIds)

  const toggleCandidate = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="lg"
      title={`Tambah Anggota ke "${groupName}"`}
      subtitle="Cari pelanggan berdasarkan nama, email, atau nomor WhatsApp lalu pilih untuk ditambahkan."
      footer={
        <>
          <Button variant="secondary" size="small" disabled={saving} onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="primary"
            size="small"
            isLoading={saving}
            disabled={selectedIds.length === 0}
            onClick={() => void onConfirm(selectedIds)}
          >
            Tambahkan ({selectedIds.length})
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Input
          type="search"
          size="small"
          placeholder="Cari nama, email, atau nomor telepon pelanggan..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={saving}
        />

        {searchError ? (
          <p className="text-xs text-[var(--id-danger)]">{searchError}</p>
        ) : null}

        <div className="max-h-80 overflow-y-auto rounded-lg border border-ui-border-base divide-y divide-ui-border-base">
          {loading ? (
            <div className="p-4 flex flex-col gap-3">
              <AdminSkeleton height={18} width="60%" />
              <AdminSkeleton height={18} width="75%" />
              <AdminSkeleton height={18} width="50%" />
            </div>
          ) : candidates.length === 0 ? (
            <AdminEmptyState
              icon={<Users className="w-5 h-5" />}
              title="Pelanggan tidak ditemukan"
              description="Coba masukkan nama, email, atau nomor WhatsApp yang lain."
            />
          ) : (
            candidates.map((customer) => {
              const alreadyMember = existingSet.has(customer.id)
              const checked = alreadyMember || selectedSet.has(customer.id)
              return (
                <label
                  key={customer.id}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm ${
                    alreadyMember
                      ? "bg-ui-bg-subtle opacity-65 cursor-not-allowed"
                      : "cursor-pointer hover:bg-ui-bg-base-hover"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Checkbox
                      checked={checked}
                      disabled={alreadyMember || saving}
                      onCheckedChange={() => !alreadyMember && toggleCandidate(customer.id)}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="truncate font-medium text-ui-fg-base">
                        {customer.full_name}
                      </span>
                      <span className="truncate text-xs text-ui-fg-subtle">
                        {customer.email || customer.id}
                        {customer.phone ? ` • ${customer.phone}` : ""}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-1.5">
                    {alreadyMember ? (
                      <AdminStatusBadge tone="info" label="Sudah Anggota" />
                    ) : (
                      <AdminStatusBadge
                        tone={customer.has_account ? "success" : "neutral"}
                        label={customer.has_account ? "Member" : "Guest"}
                      />
                    )}
                  </div>
                </label>
              )
            })
          )}
        </div>
      </div>
    </AdminModal>
  )
}

import { Button, Checkbox, Input } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type {
  AdminCustomerDetailPayload,
  AdminCustomerUpdateInput,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { AdminModal } from "../ui"

export interface CustomerEditModalProps {
  open: boolean
  customer: AdminCustomerDetailPayload | null
  saving: boolean
  onClose: () => void
  onSubmit: (payload: AdminCustomerUpdateInput) => Promise<void> | void
}

/**
 * Modal for editing customer profile fields, internal admin notes, and customer group memberships.
 */
export function CustomerEditModal({
  open,
  customer,
  saving,
  onClose,
  onSubmit,
}: CustomerEditModalProps) {
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [phone, setPhone] = useState("")
  const [adminNotes, setAdminNotes] = useState("")
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([])

  useEffect(() => {
    if (!open || !customer) return
    setFirstName(customer.first_name ?? "")
    setLastName(customer.last_name ?? "")
    setPhone(customer.phone ?? "")
    setAdminNotes(customer.admin_notes ?? "")
    setSelectedGroupIds(customer.groups.map((g) => g.id))
  }, [open, customer])

  const toggleGroup = (groupId: string) => {
    setSelectedGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    )
  }

  const handleSave = () => {
    void onSubmit({
      first_name: firstName.trim() || null,
      last_name: lastName.trim() || null,
      phone: phone.trim() || null,
      admin_notes: adminNotes.trim() || null,
      group_ids: selectedGroupIds,
    })
  }

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      title="Edit Profil & Grup Pelanggan"
      subtitle={customer ? `${customer.full_name} (${customer.email || customer.id})` : undefined}
      size="lg"
      closeDisabled={saving}
      footer={
        <>
          <Button variant="secondary" size="small" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button variant="primary" size="small" onClick={handleSave} disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ui-fg-subtle">Nama Depan</span>
            <Input
              size="small"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Contoh: Budi"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ui-fg-subtle">Nama Belakang</span>
            <Input
              size="small"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Contoh: Santoso"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ui-fg-subtle">
            Nomor Telepon / WhatsApp
          </span>
          <Input
            size="small"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0812xxxxxxxx atau +62812xxxxxxxx"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ui-fg-subtle">
            Catatan Internal Admin / CS
          </span>
          <textarea
            rows={3}
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Catatan preferensi pengiriman, PIC klinik/rumah sakit, atau riwayat CS..."
            className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-2 text-sm text-ui-fg-base placeholder:text-ui-fg-muted focus:border-ui-border-interactive focus:outline-none"
          />
        </label>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-ui-fg-subtle">Grup Pelanggan</span>
          {customer && customer.available_groups.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-ui-border-base bg-ui-bg-subtle p-3">
              {customer.available_groups.map((group) => {
                const checked = selectedGroupIds.includes(group.id)
                return (
                  <label
                    key={group.id}
                    className="flex items-center gap-2.5 cursor-pointer rounded-md px-2 py-1.5 hover:bg-ui-bg-base-hover"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleGroup(group.id)}
                    />
                    <span className="text-sm text-ui-fg-base">{group.name}</span>
                  </label>
                )
              })}
            </div>
          ) : (
            <p className="rounded-lg border border-ui-border-base bg-ui-bg-subtle px-3 py-2.5 text-xs text-ui-fg-muted">
              Belum ada grup pelanggan. Buat grup terlebih dahulu di menu Grup Pelanggan.
            </p>
          )}
        </div>
      </div>
    </AdminModal>
  )
}

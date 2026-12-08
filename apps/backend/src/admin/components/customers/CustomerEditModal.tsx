import { Button, Checkbox, Input, Label, Textarea } from "@medusajs/ui"
import { useEffect, useState, type FormEvent } from "react"
import type {
  AdminCustomerDetailPayload,
  AdminCustomerUpdateInput,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { MedusaDrawer } from "../ui"

export interface CustomerEditModalProps {
  open: boolean
  customer: AdminCustomerDetailPayload | null
  saving: boolean
  onClose: () => void
  onSubmit: (payload: AdminCustomerUpdateInput) => Promise<void> | void
}

/**
 * Slide-over Medusa Drawer for editing customer profile fields, internal notes, and group memberships.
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

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void onSubmit({
      first_name: firstName.trim() || null,
      last_name: lastName.trim() || null,
      phone: phone.trim() || null,
      admin_notes: adminNotes.trim() || null,
      group_ids: selectedGroupIds,
    })
  }

  return (
    <MedusaDrawer
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) onClose()
      }}
    >
      <MedusaDrawer.Content>
        <form onSubmit={handleSubmit} className="flex h-full flex-col">
          <MedusaDrawer.Header>
            <MedusaDrawer.Title>Edit Profil &amp; Grup Pelanggan</MedusaDrawer.Title>
            <MedusaDrawer.Description>
              {customer
                ? `${customer.full_name} (${customer.email || customer.id})`
                : "Perbarui informasi kontak, catatan internal, dan grup pelanggan."}
            </MedusaDrawer.Description>
          </MedusaDrawer.Header>

          <MedusaDrawer.Body className="flex-1 overflow-y-auto">
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cust-edit-first-name" size="small" weight="plus">
                    Nama Depan
                  </Label>
                  <Input
                    id="cust-edit-first-name"
                    size="small"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Contoh: Budi"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cust-edit-last-name" size="small" weight="plus">
                    Nama Belakang
                  </Label>
                  <Input
                    id="cust-edit-last-name"
                    size="small"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Contoh: Santoso"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cust-edit-phone" size="small" weight="plus">
                  Nomor Telepon / WhatsApp
                </Label>
                <Input
                  id="cust-edit-phone"
                  size="small"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812xxxxxxxx atau +62812xxxxxxxx"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cust-edit-notes" size="small" weight="plus">
                  Catatan Internal Admin / CS
                </Label>
                <Textarea
                  id="cust-edit-notes"
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Catatan preferensi pengiriman, PIC klinik/rumah sakit, atau riwayat CS..."
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label size="small" weight="plus">
                  Grup Pelanggan
                </Label>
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
          </MedusaDrawer.Body>

          <MedusaDrawer.Footer>
            <MedusaDrawer.Close asChild>
              <Button variant="secondary" size="small" type="button" disabled={saving}>
                Batal
              </Button>
            </MedusaDrawer.Close>
            <Button variant="primary" size="small" type="submit" isLoading={saving}>
              Simpan
            </Button>
          </MedusaDrawer.Footer>
        </form>
      </MedusaDrawer.Content>
    </MedusaDrawer>
  )
}

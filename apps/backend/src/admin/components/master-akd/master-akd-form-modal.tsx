import { Button } from "@medusajs/ui"
import type { Dispatch, FormEvent, SetStateAction } from "react"
import { useId } from "react"
import { AdminModal, ExclamationCircle, ToggleSwitch } from "../ui"
import type { MasterAkdFormState, MasterAkdRecord } from "./types"

export interface MasterAkdFormModalProps {
  open: boolean
  editingItem: MasterAkdRecord | null
  form: MasterAkdFormState
  formError: string | null
  saving: boolean
  onClose: () => void
  onChangeForm: Dispatch<SetStateAction<MasterAkdFormState>>
  onNomorIzinChange: (value: string) => void
  onSubmit: (event: FormEvent) => void | Promise<void>
}

/**
 * Create / Edit modal for Kemenkes RI Master Izin Edar (AKD / AKL) entries.
 */
export function MasterAkdFormModal({
  open,
  editingItem,
  form,
  formError,
  saving,
  onClose,
  onChangeForm,
  onNomorIzinChange,
  onSubmit,
}: MasterAkdFormModalProps) {
  const formId = useId()

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      closeDisabled={saving}
      size="lg"
      title={editingItem ? "Edit Nomor Izin Edar" : "Tambah Nomor Izin Edar"}
      subtitle="Masukkan informasi registrasi Kemenkes RI (AKD / AKL) yang valid."
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            size="small"
            onClick={onClose}
            disabled={saving}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            size="small"
            disabled={saving}
            isLoading={saving}
          >
            {saving
              ? "Menyimpan..."
              : editingItem
                ? "Simpan Perubahan"
                : "Simpan Nomor Izin"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => void onSubmit(e)}
        className="flex flex-col gap-4"
      >
        {formError ? (
          <div
            className="px-3.5 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2"
            style={{
              backgroundColor: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              color: "var(--id-danger, #ef4444)",
            }}
          >
            <ExclamationCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="akd-nomor-izin"
            className="text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Nomor Izin Edar <span style={{ color: "var(--id-danger, #ef4444)" }}>*</span>
          </label>
          <input
            id="akd-nomor-izin"
            type="text"
            required
            value={form.nomor_izin}
            onChange={(e) => onNomorIzinChange(e.target.value)}
            placeholder="cth: AKD 20902310412"
            className="w-full px-3 py-2 rounded-lg text-sm font-mono outline-none"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="akd-jenis"
              className="text-xs font-semibold"
              style={{ color: "var(--id-heading)" }}
            >
              Jenis Izin <span style={{ color: "var(--id-danger, #ef4444)" }}>*</span>
            </label>
            <select
              id="akd-jenis"
              value={form.jenis}
              onChange={(e) =>
                onChangeForm((prev) => ({
                  ...prev,
                  jenis: e.target.value === "AKL" ? "AKL" : "AKD",
                }))
              }
              className="w-full px-3 py-2 rounded-lg text-sm outline-none"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                border: "1px solid var(--id-border)",
                color: "var(--id-text)",
              }}
            >
              <option value="AKD">AKD — Dalam Negeri</option>
              <option value="AKL">AKL — Luar Negeri</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="akd-masa-berlaku"
              className="text-xs font-semibold"
              style={{ color: "var(--id-heading)" }}
            >
              Masa Berlaku (Opsional)
            </label>
            <input
              id="akd-masa-berlaku"
              type="date"
              value={form.masa_berlaku}
              onChange={(e) =>
                onChangeForm((prev) => ({ ...prev, masa_berlaku: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg text-sm outline-none"
              style={{
                backgroundColor: "var(--id-surface-subtle)",
                border: "1px solid var(--id-border)",
                color: "var(--id-text)",
              }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="akd-nama-produk"
            className="text-xs font-semibold"
            style={{ color: "var(--id-heading)" }}
          >
            Nama Produk Sesuai Izin{" "}
            <span style={{ color: "var(--id-danger, #ef4444)" }}>*</span>
          </label>
          <input
            id="akd-nama-produk"
            type="text"
            required
            value={form.nama_produk}
            onChange={(e) =>
              onChangeForm((prev) => ({ ...prev, nama_produk: e.target.value }))
            }
            placeholder="cth: Disposable Syringe 3-Part Luer Lock 3 ml Steril"
            className="w-full px-3 py-2 rounded-lg text-sm outline-none"
            style={{
              backgroundColor: "var(--id-surface-subtle)",
              border: "1px solid var(--id-border)",
              color: "var(--id-text)",
            }}
          />
        </div>

        <ToggleSwitch
          checked={form.is_active}
          onChange={(checked) =>
            onChangeForm((prev) => ({ ...prev, is_active: checked }))
          }
          label="Status Aktif"
          description="Tampilkan nomor izin ini sebagai pilihan di form produk."
          disabled={saving}
        />
      </form>
    </AdminModal>
  )
}

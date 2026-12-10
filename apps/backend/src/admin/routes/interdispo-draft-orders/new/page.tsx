import { Button, toast } from "@medusajs/ui"
import { useCallback, useState } from "react"
import { DraftOrderForm } from "../../../components/draft-orders/DraftOrderForm"
import type { DraftOrderRecord } from "../../../components/draft-orders/types"
import { RoutePermissionGuard } from "../../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  AdminPageHeader,
  ArrowLeft,
} from "../../../components/ui"
import { navigateAdmin } from "../../../lib/admin-navigation"
import "../../../styles/interdispo-admin.css"

function CreateDraftOrderContent() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleCreated = useCallback((created: DraftOrderRecord) => {
    toast.success(`Draf pesanan ${created.displayId} berhasil dibuat.`)
    navigateAdmin(`/app/interdispo-draft-orders/${encodeURIComponent(created.id)}`)
  }, [])

  const handleBack = useCallback(() => {
    navigateAdmin("/app/interdispo-draft-orders")
  }, [])

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        badge="Draf Pesanan"
        title="Buat Draf Pesanan Baru"
        subtitle="Susun pesanan manual untuk pelanggan, pilih produk katalog, alamat, dan opsi pengiriman."
        actions={
          <Button variant="transparent" size="small" onClick={handleBack}>
            <ArrowLeft className="w-4 h-4" />
            Draf Pesanan
          </Button>
        }
      />

      {errorMessage ? (
        <AdminFeedbackBanner
          type="error"
          message={errorMessage}
          onClose={() => setErrorMessage(null)}
        />
      ) : null}

      <DraftOrderForm
        onCreated={handleCreated}
        onCancel={handleBack}
        onError={setErrorMessage}
      />
    </div>
  )
}

export default function InterdispoCreateDraftOrderPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.orders">
      <CreateDraftOrderContent />
    </RoutePermissionGuard>
  )
}

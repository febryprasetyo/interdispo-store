import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button } from "@medusajs/ui"
import { type ComponentType, useMemo, useState } from "react"
import { CampaignListPanel } from "../../components/promotions/CampaignListPanel"
import {
  CreateEditCampaignModal,
  DeleteCampaignModal,
} from "../../components/promotions/CampaignModals"
import { PromotionListPanel } from "../../components/promotions/PromotionListPanel"
import {
  CreateEditPromotionModal,
  DeletePromotionModal,
} from "../../components/promotions/PromotionModals"
import {
  type CampaignRecord,
  formatPromoCount,
  type PromotionRecord,
} from "../../components/promotions/types"
import { usePromotionsAndCampaigns } from "../../components/promotions/use-promotions"
import { RoutePermissionGuard } from "../../components/rbac/route-permission-guard"
import {
  AdminFeedbackBanner,
  type AdminKpiItem,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSegmentedControl,
  ArrowPath,
  CheckCircleSolid,
  ClockSolid,
  CreditCard,
  Plus,
  Tag,
} from "../../components/ui"
import "../../styles/interdispo-admin.css"

type PromotionsTab = "promotions" | "campaigns"

export const config = defineRouteConfig({
  label: "Promo & Kampanye",
  icon: Tag as ComponentType,
})

function InterdispoPromotionsContent() {
  const state = usePromotionsAndCampaigns()
  const [activeTab, setActiveTab] = useState<PromotionsTab>("promotions")

  const [promoModalOpen, setPromoModalOpen] = useState(false)
  const [editingPromo, setEditingPromo] = useState<PromotionRecord | null>(null)
  const [deletingPromo, setDeletingPromo] = useState<PromotionRecord | null>(null)

  const [campaignModalOpen, setCampaignModalOpen] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<CampaignRecord | null>(null)
  const [deletingCampaign, setDeletingCampaign] = useState<CampaignRecord | null>(null)

  const kpiItems: AdminKpiItem[] = useMemo(
    () => [
      { label: "Total Promo", value: formatPromoCount(state.kpis.totalPromotions), sub: "Voucher & diskon terdaftar", icon: <Tag className="w-4 h-4" /> },
      { label: "Promo Aktif", value: formatPromoCount(state.kpis.activePromotions), sub: "Berlaku saat checkout", icon: <CheckCircleSolid className="w-4 h-4" /> },
      { label: "Total Kampanye", value: formatPromoCount(state.kpis.totalCampaigns), sub: "Kelompok promo & budget", icon: <CreditCard className="w-4 h-4" /> },
      { label: "Promo Otomatis", value: formatPromoCount(state.kpis.automaticPromotions), sub: "Aktif tanpa kode voucher", icon: <ClockSolid className="w-4 h-4" /> },
    ],
    [state.kpis]
  )

  const tabOptions = useMemo(
    () => [
      { value: "promotions" as const, label: `Promo & Voucher (${state.promotions.length})` },
      { value: "campaigns" as const, label: `Kampanye & Budget (${state.campaigns.length})` },
    ],
    [state.promotions.length, state.campaigns.length]
  )

  return (
    <div className="w-full flex flex-col gap-y-5 pb-10">
      <AdminPageHeader
        title="Promo & Kampanye"
        subtitle="Kelola kode voucher, diskon otomatis, serta periode dan budget kampanye promosi."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="small" isLoading={state.loading} onClick={() => void state.reload()}>
              <ArrowPath className="w-4 h-4" />
              Muat Ulang
            </Button>
            <Button
              variant="primary"
              size="small"
              onClick={() => {
                if (activeTab === "promotions") {
                  setEditingPromo(null)
                  setPromoModalOpen(true)
                } else {
                  setEditingCampaign(null)
                  setCampaignModalOpen(true)
                }
              }}
            >
              <Plus className="w-4 h-4" />
              {activeTab === "promotions" ? "Buat Promo" : "Buat Kampanye"}
            </Button>
          </div>
        }
      />

      {state.error ? (
        <AdminFeedbackBanner type="error" message={state.error} onClose={() => state.setError(null)} />
      ) : null}

      {state.successMessage ? (
        <AdminFeedbackBanner type="success" message={state.successMessage} onClose={() => state.setSuccessMessage(null)} />
      ) : null}

      <AdminKpiStrip
        items={kpiItems}
        loading={state.loading && state.promotions.length === 0 && state.campaigns.length === 0}
        columns={4}
      />

      <div className="flex items-center justify-between">
        <AdminSegmentedControl<PromotionsTab>
          label="Tampilan promo dan kampanye"
          value={activeTab}
          options={tabOptions}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === "promotions" ? (
        <PromotionListPanel
          promotions={state.paginatedPromotions}
          total={state.promoTotal}
          offset={state.promoOffset}
          limit={state.promoLimit}
          loading={state.loading}
          segment={state.promoSegment}
          searchQuery={state.promoSearch}
          onSearchChange={state.setPromoSearch}
          onSegmentChange={state.setPromoSegment}
          onOffsetChange={state.setPromoOffset}
          onEditPromotion={(promo) => { setEditingPromo(promo); setPromoModalOpen(true) }}
          onDeletePromotion={setDeletingPromo}
        />
      ) : (
        <CampaignListPanel
          campaigns={state.paginatedCampaigns}
          promotionCountByCampaign={state.promotionCountByCampaign}
          total={state.campaignTotal}
          offset={state.campaignOffset}
          limit={state.campaignLimit}
          loading={state.loading}
          searchQuery={state.campaignSearch}
          onSearchChange={state.setCampaignSearch}
          onOffsetChange={state.setCampaignOffset}
          onEditCampaign={(camp) => { setEditingCampaign(camp); setCampaignModalOpen(true) }}
          onDeleteCampaign={setDeletingCampaign}
        />
      )}

      <CreateEditPromotionModal
        open={promoModalOpen}
        promotion={editingPromo}
        campaigns={state.campaigns}
        saving={state.submitting}
        onClose={() => { setPromoModalOpen(false); setEditingPromo(null) }}
        onSubmit={async (payload) => {
          const ok = await state.savePromotion(editingPromo?.id ?? null, payload)
          if (ok) { setPromoModalOpen(false); setEditingPromo(null) }
        }}
      />
      <DeletePromotionModal
        open={Boolean(deletingPromo)}
        promotion={deletingPromo}
        loading={state.submitting}
        onClose={() => setDeletingPromo(null)}
        onConfirm={async () => {
          if (!deletingPromo) return
          const ok = await state.removePromotion(deletingPromo.id)
          if (ok) setDeletingPromo(null)
        }}
      />
      <CreateEditCampaignModal
        open={campaignModalOpen}
        campaign={editingCampaign}
        saving={state.submitting}
        onClose={() => { setCampaignModalOpen(false); setEditingCampaign(null) }}
        onSubmit={async (payload) => {
          const ok = await state.saveCampaign(editingCampaign?.id ?? null, payload)
          if (ok) { setCampaignModalOpen(false); setEditingCampaign(null) }
        }}
      />
      <DeleteCampaignModal
        open={Boolean(deletingCampaign)}
        campaign={deletingCampaign}
        loading={state.submitting}
        onClose={() => setDeletingCampaign(null)}
        onConfirm={async () => {
          if (!deletingCampaign) return
          const ok = await state.removeCampaign(deletingCampaign.id)
          if (ok) setDeletingCampaign(null)
        }}
      />
    </div>
  )
}

export default function InterdispoPromotionsPage() {
  return (
    <RoutePermissionGuard requiredPermission="module.promotions">
      <InterdispoPromotionsContent />
    </RoutePermissionGuard>
  )
}

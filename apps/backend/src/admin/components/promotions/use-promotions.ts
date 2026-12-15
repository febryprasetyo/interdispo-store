import { useCallback, useEffect, useMemo, useState } from "react"
import {
  createCampaignApi,
  createPromotionApi,
  deleteCampaignApi,
  deletePromotionApi,
  listCampaignsApi,
  listPromotionsApi,
  updateCampaignApi,
  updatePromotionApi,
} from "./promotion-api"
import type {
  CampaignRecord,
  CreateCampaignInput,
  CreatePromotionInput,
  PromotionRecord,
  PromotionsKpiSummary,
  PromotionStatusSegment,
  UpdateCampaignInput,
  UpdatePromotionInput,
} from "./types"

const DEFAULT_PAGE_LIMIT = 15

export function usePromotionsAndCampaigns() {
  const [promotions, setPromotions] = useState<PromotionRecord[]>([])
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [promoSearch, setPromoSearch] = useState("")
  const [promoSegment, setPromoSegment] = useState<PromotionStatusSegment>("all")
  const [promoOffset, setPromoOffset] = useState(0)

  const [campaignSearch, setCampaignSearch] = useState("")
  const [campaignOffset, setCampaignOffset] = useState(0)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [promoData, campaignData] = await Promise.all([
        listPromotionsApi(),
        listCampaignsApi(),
      ])
      setPromotions(promoData)
      setCampaigns(campaignData)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data promo dan kampanye."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const handlePromoSearchChange = useCallback((value: string) => {
    setPromoSearch(value)
    setPromoOffset(0)
  }, [])

  const handlePromoSegmentChange = useCallback((value: PromotionStatusSegment) => {
    setPromoSegment(value)
    setPromoOffset(0)
  }, [])

  const handleCampaignSearchChange = useCallback((value: string) => {
    setCampaignSearch(value)
    setCampaignOffset(0)
  }, [])

  const kpis = useMemo<PromotionsKpiSummary>(() => {
    let activePromotions = 0
    let automaticPromotions = 0
    for (const promo of promotions) {
      if (promo.status === "active") activePromotions += 1
      if (promo.is_automatic) automaticPromotions += 1
    }
    return {
      totalPromotions: promotions.length,
      activePromotions,
      totalCampaigns: campaigns.length,
      automaticPromotions,
    }
  }, [promotions, campaigns])

  const promotionCountByCampaign = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const promo of promotions) {
      const cid = promo.campaign_id ?? promo.campaign?.id
      if (cid) {
        counts[cid] = (counts[cid] ?? 0) + 1
      }
    }
    return counts
  }, [promotions])

  const filteredPromotions = useMemo(() => {
    const q = promoSearch.trim().toLowerCase()
    return promotions.filter((promo) => {
      if (promoSegment !== "all" && (promo.status ?? "draft") !== promoSegment) {
        return false
      }
      if (!q) return true
      const code = (promo.code ?? "").toLowerCase()
      const campaignName = (promo.campaign?.name ?? "").toLowerCase()
      const campaignId = (promo.campaign?.campaign_identifier ?? "").toLowerCase()
      return code.includes(q) || campaignName.includes(q) || campaignId.includes(q)
    })
  }, [promotions, promoSearch, promoSegment])

  const paginatedPromotions = useMemo(
    () => filteredPromotions.slice(promoOffset, promoOffset + DEFAULT_PAGE_LIMIT),
    [filteredPromotions, promoOffset]
  )

  const filteredCampaigns = useMemo(() => {
    const q = campaignSearch.trim().toLowerCase()
    if (!q) return campaigns
    return campaigns.filter((c) => {
      const name = (c.name ?? "").toLowerCase()
      const identifier = (c.campaign_identifier ?? "").toLowerCase()
      const desc = (c.description ?? "").toLowerCase()
      return name.includes(q) || identifier.includes(q) || desc.includes(q)
    })
  }, [campaigns, campaignSearch])

  const paginatedCampaigns = useMemo(
    () => filteredCampaigns.slice(campaignOffset, campaignOffset + DEFAULT_PAGE_LIMIT),
    [filteredCampaigns, campaignOffset]
  )

  const savePromotion = useCallback(
    async (
      id: string | null,
      payload: CreatePromotionInput | UpdatePromotionInput
    ): Promise<boolean> => {
      setSubmitting(true)
      setError(null)
      setSuccessMessage(null)
      try {
        if (id) {
          await updatePromotionApi(id, payload as UpdatePromotionInput)
          setSuccessMessage("Promo berhasil diperbarui.")
        } else {
          await createPromotionApi(payload as CreatePromotionInput)
          setSuccessMessage("Promo baru berhasil dibuat.")
        }
        await reload()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menyimpan data promo.")
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [reload]
  )

  const removePromotion = useCallback(
    async (id: string): Promise<boolean> => {
      setSubmitting(true)
      setError(null)
      setSuccessMessage(null)
      try {
        await deletePromotionApi(id)
        setSuccessMessage("Promo berhasil dihapus.")
        await reload()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus promo.")
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [reload]
  )

  const saveCampaign = useCallback(
    async (
      id: string | null,
      payload: CreateCampaignInput | UpdateCampaignInput
    ): Promise<boolean> => {
      setSubmitting(true)
      setError(null)
      setSuccessMessage(null)
      try {
        if (id) {
          await updateCampaignApi(id, payload as UpdateCampaignInput)
          setSuccessMessage("Kampanye berhasil diperbarui.")
        } else {
          await createCampaignApi(payload as CreateCampaignInput)
          setSuccessMessage("Kampanye baru berhasil dibuat.")
        }
        await reload()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menyimpan data kampanye.")
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [reload]
  )

  const removeCampaign = useCallback(
    async (id: string): Promise<boolean> => {
      setSubmitting(true)
      setError(null)
      setSuccessMessage(null)
      try {
        await deleteCampaignApi(id)
        setSuccessMessage("Kampanye berhasil dihapus.")
        await reload()
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus kampanye.")
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [reload]
  )

  return {
    promotions,
    campaigns,
    loading,
    submitting,
    error,
    setError,
    successMessage,
    setSuccessMessage,
    kpis,
    promotionCountByCampaign,
    promoSearch,
    setPromoSearch: handlePromoSearchChange,
    promoSegment,
    setPromoSegment: handlePromoSegmentChange,
    promoOffset,
    setPromoOffset,
    promoLimit: DEFAULT_PAGE_LIMIT,
    promoTotal: filteredPromotions.length,
    paginatedPromotions,
    campaignSearch,
    setCampaignSearch: handleCampaignSearchChange,
    campaignOffset,
    setCampaignOffset,
    campaignLimit: DEFAULT_PAGE_LIMIT,
    campaignTotal: filteredCampaigns.length,
    paginatedCampaigns,
    reload,
    savePromotion,
    removePromotion,
    saveCampaign,
    removeCampaign,
  }
}

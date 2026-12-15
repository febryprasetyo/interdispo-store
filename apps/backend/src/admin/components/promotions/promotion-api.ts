import { rbacFetch } from "../../lib/admin-access"
import type {
  CampaignRecord,
  CreateCampaignInput,
  CreatePromotionInput,
  PromotionRecord,
  UpdateCampaignInput,
  UpdatePromotionInput,
} from "./types"

interface ApiErrorShape {
  message?: string
}

async function parseJsonOrThrow<T>(res: Response, fallbackMessage: string): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & ApiErrorShape
  if (!res.ok) {
    throw new Error(data.message ?? `${fallbackMessage} (HTTP ${res.status})`)
  }
  return data
}

export async function listPromotionsApi(): Promise<PromotionRecord[]> {
  const params = new URLSearchParams({
    limit: "200",
    fields: "+campaign.id,+campaign.name,+campaign.campaign_identifier",
  })
  const res = await rbacFetch(`/admin/promotions?${params.toString()}`)
  const data = await parseJsonOrThrow<{ promotions?: PromotionRecord[] }>(
    res,
    "Gagal memuat daftar promo dan voucher."
  )
  return Array.isArray(data.promotions) ? data.promotions : []
}

export async function createPromotionApi(
  payload: CreatePromotionInput
): Promise<PromotionRecord> {
  const res = await rbacFetch("/admin/promotions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonOrThrow<{ promotion?: PromotionRecord }>(
    res,
    "Gagal membuat promo baru."
  )
  if (!data.promotion) {
    throw new Error("Respons pembuatan promo tidak valid.")
  }
  return data.promotion
}

export async function updatePromotionApi(
  id: string,
  payload: UpdatePromotionInput
): Promise<PromotionRecord> {
  const res = await rbacFetch(`/admin/promotions/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonOrThrow<{ promotion?: PromotionRecord }>(
    res,
    "Gagal memperbarui promo."
  )
  if (!data.promotion) {
    throw new Error("Respons pembaruan promo tidak valid.")
  }
  return data.promotion
}

export async function deletePromotionApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/promotions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  await parseJsonOrThrow<Record<string, unknown>>(res, "Gagal menghapus promo.")
}

export async function listCampaignsApi(): Promise<CampaignRecord[]> {
  const params = new URLSearchParams({
    limit: "200",
  })
  const res = await rbacFetch(`/admin/campaigns?${params.toString()}`)
  const data = await parseJsonOrThrow<{ campaigns?: CampaignRecord[] }>(
    res,
    "Gagal memuat daftar kampanye."
  )
  return Array.isArray(data.campaigns) ? data.campaigns : []
}

export async function createCampaignApi(
  payload: CreateCampaignInput
): Promise<CampaignRecord> {
  const res = await rbacFetch("/admin/campaigns", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonOrThrow<{ campaign?: CampaignRecord }>(
    res,
    "Gagal membuat kampanye baru."
  )
  if (!data.campaign) {
    throw new Error("Respons pembuatan kampanye tidak valid.")
  }
  return data.campaign
}

export async function updateCampaignApi(
  id: string,
  payload: UpdateCampaignInput
): Promise<CampaignRecord> {
  const res = await rbacFetch(`/admin/campaigns/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonOrThrow<{ campaign?: CampaignRecord }>(
    res,
    "Gagal memperbarui kampanye."
  )
  if (!data.campaign) {
    throw new Error("Respons pembaruan kampanye tidak valid.")
  }
  return data.campaign
}

export async function deleteCampaignApi(id: string): Promise<void> {
  const res = await rbacFetch(`/admin/campaigns/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  await parseJsonOrThrow<Record<string, unknown>>(res, "Gagal menghapus kampanye.")
}

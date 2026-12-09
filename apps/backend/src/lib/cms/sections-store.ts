import type {
  CmsOverviewResponse,
  CmsSectionConfigMap,
  CmsSectionKey,
  CmsSectionRecord,
  CmsSectionSummary,
} from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { getPgPool } from "../db"
import { seedCmsData } from "../../scripts/seed-cms"
import { CMS_SECTION_KEYS, cloneDefaultSection } from "./defaults"

let seedPromise: Promise<void> | null = null

/** Lazily provisions CMS tables & baseline rows once per process. */
export function ensureCmsSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedCmsData(getPgPool())
      .then(() => undefined)
      .catch((err) => {
        seedPromise = null
        throw err
      })
  }
  return seedPromise
}

interface SectionRow {
  section_key: string
  payload: unknown
  updated_by: string | null
  updated_at: Date | string | null
}

function toIso(value: Date | string | null): string | null {
  if (!value) return null
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

/** Back-fills fields added after a section row was stored (e.g. store_location.faqSection). */
function hydratePayload<K extends CmsSectionKey>(key: K, payload: CmsSectionConfigMap[K]): CmsSectionConfigMap[K] {
  if (key === "store_location") {
    const loc = payload as CmsSectionConfigMap["store_location"]
    const def = cloneDefaultSection("store_location").faqSection
    const faq = loc.faqSection
    return {
      ...loc,
      faqSection: { heading: faq?.heading ?? def.heading, items: Array.isArray(faq?.items) ? faq.items : def.items },
    } as CmsSectionConfigMap[K]
  }
  return payload
}

/**
 * Reads a section from PostgreSQL. Falls back to the baseline default when the
 * database is unreachable so the public storefront never breaks.
 */
export async function getCmsSection<K extends CmsSectionKey>(key: K): Promise<CmsSectionRecord<K>> {
  try {
    await ensureCmsSeeded()
    const res = await getPgPool().query<SectionRow>(
      `SELECT section_key, payload, updated_by, updated_at
         FROM interdispo_cms_sections WHERE section_key = $1`,
      [key]
    )
    const row = res.rows[0]
    if (row) {
      return {
        sectionKey: key,
        payload: hydratePayload(key, row.payload as CmsSectionConfigMap[K]),
        updatedBy: row.updated_by,
        updatedAt: toIso(row.updated_at),
      }
    }
  } catch (err) {
    console.warn(`[cms] Failed to read section "${key}", using default:`, (err as Error).message)
  }
  return { sectionKey: key, payload: cloneDefaultSection(key), updatedBy: null, updatedAt: null }
}

export async function getCmsSectionPayload<K extends CmsSectionKey>(key: K): Promise<CmsSectionConfigMap[K]> {
  return (await getCmsSection(key)).payload
}

export async function getAllCmsSections(): Promise<CmsSectionRecord[]> {
  return Promise.all(CMS_SECTION_KEYS.map((key) => getCmsSection(key))) as Promise<CmsSectionRecord[]>
}

/** Persists a validated section payload (write errors propagate to the caller). */
export async function upsertCmsSection<K extends CmsSectionKey>(
  key: K,
  payload: CmsSectionConfigMap[K],
  actorEmail: string | null
): Promise<CmsSectionRecord<K>> {
  await ensureCmsSeeded()
  const res = await getPgPool().query<SectionRow>(
    `INSERT INTO interdispo_cms_sections (section_key, payload, updated_by, updated_at)
     VALUES ($1, $2::jsonb, $3, NOW())
     ON CONFLICT (section_key)
     DO UPDATE SET payload = EXCLUDED.payload, updated_by = EXCLUDED.updated_by, updated_at = NOW()
     RETURNING section_key, payload, updated_by, updated_at`,
    [key, JSON.stringify(payload), actorEmail]
  )
  const row = res.rows[0]
  return {
    sectionKey: key,
    payload: row.payload as CmsSectionConfigMap[K],
    updatedBy: row.updated_by,
    updatedAt: toIso(row.updated_at),
  }
}

function countItems(items: Array<{ isActive?: boolean }>): { activeCount: number; totalCount: number } {
  return {
    activeCount: items.filter((i) => i.isActive !== false).length,
    totalCount: items.length,
  }
}

/** Builds per-section activity counts used by the Admin CMS hub. */
export function summarizeSection(record: CmsSectionRecord): CmsSectionSummary {
  const base = { sectionKey: record.sectionKey, updatedBy: record.updatedBy, updatedAt: record.updatedAt ?? "" }
  const p = record.payload as unknown as Record<string, unknown>
  switch (record.sectionKey) {
    case "top_utility_bar": {
      const cfg = record.payload as CmsSectionConfigMap["top_utility_bar"]
      return { ...base, ...countItems(cfg.items), isEnabled: cfg.enabled }
    }
    case "hero_slider": {
      const cfg = record.payload as CmsSectionConfigMap["hero_slider"]
      const counts = countItems(cfg.slides)
      return { ...base, ...counts, isEnabled: counts.activeCount > 0 }
    }
    case "best_deals": {
      const cfg = record.payload as CmsSectionConfigMap["best_deals"]
      const total = cfg.selectionMode === "manual" ? cfg.productIds.length : cfg.maxItems
      return { ...base, activeCount: cfg.enabled ? total : 0, totalCount: total, isEnabled: cfg.enabled }
    }
    case "store_location": {
      const cfg = record.payload as CmsSectionConfigMap["store_location"]
      const total = cfg.guaranteesSection.items.length
      return { ...base, activeCount: total, totalCount: total, isEnabled: true }
    }
    default: {
      const items = (p.items as Array<{ isActive?: boolean }>) ?? []
      const counts = countItems(items)
      return { ...base, ...counts, isEnabled: counts.activeCount > 0 }
    }
  }
}

export async function buildCmsOverview(
  articleCounts: CmsOverviewResponse["articles"]
): Promise<CmsOverviewResponse> {
  const sections = await getAllCmsSections()
  return { sections: sections.map(summarizeSection), articles: articleCounts }
}

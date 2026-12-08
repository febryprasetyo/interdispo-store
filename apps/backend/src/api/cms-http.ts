import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CmsStoreError } from "../lib/cms"
import { getUserEffectiveAccess } from "../lib/rbac-store"
import { safeError } from "../lib/safe-error"

/** Resolves the acting admin's email for CMS audit columns (null when unknown). */
export async function resolveActorEmail(req: MedusaRequest): Promise<string | null> {
  const actorId = (req as unknown as { auth_context?: { actor_id?: string } }).auth_context?.actor_id
  if (!actorId) return null
  try {
    const record = await getUserEffectiveAccess(actorId)
    return record?.user.email ?? actorId
  } catch {
    return actorId
  }
}

export function sendValidationError(
  res: MedusaResponse,
  issues: Array<{ path: string; message: string }>
): void {
  res.status(400).json({ type: "invalid_data", code: "CMS_VALIDATION_FAILED", message: "Data konten tidak valid.", issues })
}

export function sendCmsError(res: MedusaResponse, error: unknown, context: string): void {
  if (error instanceof CmsStoreError) {
    res.status(error.status).json({ type: "invalid_data", code: error.code, message: error.message })
    return
  }
  console.error(`[cms] ${context} failed:`, safeError(error))
  res.status(500).json({ type: "unknown_error", code: "CMS_INTERNAL_ERROR", message: "Terjadi kesalahan pada server CMS." })
}

export function queryString(value: unknown): string | undefined {
  if (Array.isArray(value)) return queryString(value[0])
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

export function queryInt(value: unknown, fallback: number): number {
  const n = Number(queryString(value))
  return Number.isFinite(n) ? Math.floor(n) : fallback
}

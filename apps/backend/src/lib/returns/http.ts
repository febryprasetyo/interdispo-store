import type { MedusaResponse } from "@medusajs/framework/http"
import { ReturnsError } from "./types"
import { safeError } from "../safe-error"

export function sendReturnsError(
  res: MedusaResponse,
  err: unknown,
  context: string
): void {
  if (err instanceof ReturnsError) {
    res.status(err.status).json({
      type:
        err.status === 403
          ? "not_allowed"
          : err.status === 404
            ? "not_found"
            : "invalid_data",
      code: err.code,
      message: err.message,
      error: err.message,
    })
    return
  }

  console.error(`[returns/${context}] error:`, safeError(err))
  res.status(500).json({
    type: "server_error",
    code: "RETURNS_INTERNAL_ERROR",
    message: "Terjadi kesalahan saat memproses klaim retur.",
    error: "Terjadi kesalahan saat memproses klaim retur.",
  })
}

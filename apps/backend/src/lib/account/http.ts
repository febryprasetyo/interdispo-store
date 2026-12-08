import type { MedusaResponse } from "@medusajs/framework/http"
import { AccountError } from "./types"
import { safeError } from "../safe-error"

export function sendAccountError(
  res: MedusaResponse,
  err: unknown,
  context: string
): void {
  if (err instanceof AccountError) {
    res.status(err.status).json({
      type:
        err.status === 401
          ? "unauthorized"
          : err.status === 404
            ? "not_found"
            : "invalid_data",
      code: err.code,
      message: err.message,
      error: err.message,
    })
    return
  }

  console.error(`[store/interdispo/account/${context}] error:`, safeError(err))
  res.status(500).json({
    type: "server_error",
    code: "ACCOUNT_INTERNAL_ERROR",
    message: "Terjadi kesalahan saat memproses data akun.",
    error: "Terjadi kesalahan saat memproses data akun.",
  })
}

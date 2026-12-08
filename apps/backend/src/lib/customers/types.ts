import type { MedusaResponse } from "@medusajs/framework/http"
import type { AdminCustomerSegmentFilter } from "@interdispo/shared-types" with { "resolution-mode": "import" }
import { safeError } from "../safe-error"

export interface AdminCustomerListQuery {
  q?: string
  segment?: AdminCustomerSegmentFilter | string
  group_id?: string
  limit?: number
  offset?: number
}

export class AdminCustomerError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "AdminCustomerError"
    this.status = status
    this.code = code
  }
}

export function sendAdminCustomerError(
  res: MedusaResponse,
  err: unknown,
  context: string
): void {
  if (err instanceof AdminCustomerError) {
    res.status(err.status).json({
      type:
        err.status === 404
          ? "not_found"
          : err.status === 403
            ? "not_allowed"
            : "invalid_data",
      code: err.code,
      message: err.message,
      error: err.message,
    })
    return
  }

  console.error(`[admin/interdispo/customers/${context}] error:`, safeError(err))
  res.status(500).json({
    type: "server_error",
    code: "ADMIN_CUSTOMERS_INTERNAL_ERROR",
    message: "Terjadi kesalahan saat memproses data pelanggan.",
    error: "Terjadi kesalahan saat memproses data pelanggan.",
  })
}

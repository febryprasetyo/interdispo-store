/**
 * Midtrans Core API kerap menolak transaksi dengan HTTP 200 dan `status_code` non-2xx di body
 * (mis. "402 Payment channel is not activated" saat akun bisnis masih direview).
 * Charge hanya dianggap berhasil bila status di body 200 (sukses/capture) atau 201 (pending).
 */
const CHARGE_ACCEPTED_STATUS = new Set([200, 201])

export type MidtransChargeErrorCode =
  | "PAYMENT_CHANNEL_NOT_ACTIVE"
  | "PAYMENT_GATEWAY_UNAVAILABLE"
  | "PAYMENT_REJECTED"

const USER_MESSAGES: Record<MidtransChargeErrorCode, string> = {
  PAYMENT_CHANNEL_NOT_ACTIVE:
    "Metode pembayaran ini belum dapat digunakan. Silakan pilih metode pembayaran lain atau hubungi CS kami.",
  PAYMENT_GATEWAY_UNAVAILABLE:
    "Layanan pembayaran sedang tidak tersedia. Silakan coba beberapa saat lagi atau hubungi CS kami.",
  PAYMENT_REJECTED:
    "Pembayaran ditolak oleh penyedia pembayaran. Silakan coba metode pembayaran lain.",
}

/** A charge Midtrans did not accept; `message` is safe to show to the customer. */
export class MidtransChargeError extends Error {
  constructor(
    public readonly code: MidtransChargeErrorCode,
    public readonly providerStatus: number,
    public readonly providerMessage: string
  ) {
    super(USER_MESSAGES[code])
    this.name = "MidtransChargeError"
  }
}

function classify(providerStatus: number, providerMessage: string): MidtransChargeErrorCode {
  if (/not (been )?activated|not enabled|not active|inactive/i.test(providerMessage)) {
    return "PAYMENT_CHANNEL_NOT_ACTIVE"
  }
  if (providerStatus === 401 || providerStatus === 403 || providerStatus >= 500) {
    return "PAYMENT_GATEWAY_UNAVAILABLE"
  }
  if (providerStatus === 402) return "PAYMENT_CHANNEL_NOT_ACTIVE"
  return "PAYMENT_REJECTED"
}

/**
 * Throws MidtransChargeError when either the HTTP status or the body `status_code` says the
 * charge was not accepted. A body without `status_code` falls back to the HTTP status.
 */
export function assertChargeAccepted(httpStatus: number, raw: Record<string, unknown>): void {
  const bodyStatus = Number(raw.status_code)
  const httpOk = httpStatus >= 200 && httpStatus < 300
  const bodyOk = !Number.isFinite(bodyStatus) || CHARGE_ACCEPTED_STATUS.has(bodyStatus)
  if (httpOk && bodyOk) return

  const providerStatus = Number.isFinite(bodyStatus) && !bodyOk ? bodyStatus : httpStatus
  const validation = Array.isArray(raw.validation_messages)
    ? ` (${raw.validation_messages.map(String).join("; ")})`
    : ""
  const providerMessage = `${String(raw.status_message ?? "Midtrans charge failed")}${validation}`.slice(0, 500)
  throw new MidtransChargeError(classify(providerStatus, providerMessage), providerStatus, providerMessage)
}

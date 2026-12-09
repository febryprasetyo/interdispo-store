export type BiteshipErrorCode =
  | "BITESHIP_INSUFFICIENT_BALANCE"
  | "BITESHIP_API_ERROR"

export type BiteshipSimulatedError = "insufficient_balance"

export const BITESHIP_INSUFFICIENT_BALANCE_MESSAGE =
  "Saldo deposit Biteship tidak mencukupi untuk membuat resi & request pickup. Silakan lakukan top-up saldo melalui portal Biteship (dashboard.biteship.com) lalu coba lagi."

const INSUFFICIENT_BALANCE_PATTERN =
  /insufficient\s+(balance|fund|funds|credit|deposit)|not\s+have\s+sufficient\s+balance|saldo\s+(tidak\s+mencukupi|kurang)/i

const SIMULATE_NOTE_PATTERN = /\[SIMULATE_INSUFFICIENT_BALANCE\]/i

export class BiteshipProviderError extends Error {
  constructor(
    public readonly httpStatus: number,
    public readonly code: BiteshipErrorCode,
    message: string,
    public readonly providerCode?: number | string,
    public readonly rawMessage?: string
  ) {
    super(message)
    this.name = "BiteshipProviderError"
  }
}

function extractRawErrorMessage(json: Record<string, unknown>): string | undefined {
  if (typeof json.error === "string" && json.error.trim()) {
    return json.error.trim()
  }
  if (typeof json.message === "string" && json.message.trim()) {
    return json.message.trim()
  }
  return undefined
}

export function isInsufficientBalanceResponse(
  httpStatus: number,
  json: Record<string, unknown>
): boolean {
  if (httpStatus === 402) return true
  const codeStr = json.code !== undefined && json.code !== null ? String(json.code) : ""
  if (codeStr === "40200000") return true
  const rawMessage = extractRawErrorMessage(json)
  return Boolean(rawMessage && INSUFFICIENT_BALANCE_PATTERN.test(rawMessage))
}

export function createBiteshipApiError(
  httpStatus: number,
  json: Record<string, unknown>
): BiteshipProviderError {
  const rawMessage = extractRawErrorMessage(json)
  const providerCode =
    typeof json.code === "number" || typeof json.code === "string"
      ? json.code
      : undefined

  if (isInsufficientBalanceResponse(httpStatus, json)) {
    return new BiteshipProviderError(
      402,
      "BITESHIP_INSUFFICIENT_BALANCE",
      BITESHIP_INSUFFICIENT_BALANCE_MESSAGE,
      providerCode ?? 40200000,
      rawMessage
    )
  }

  return new BiteshipProviderError(
    httpStatus,
    "BITESHIP_API_ERROR",
    rawMessage || `Biteship HTTP ${httpStatus}`,
    providerCode,
    rawMessage
  )
}

export function createSimulatedInsufficientBalanceError(): BiteshipProviderError {
  return new BiteshipProviderError(
    402,
    "BITESHIP_INSUFFICIENT_BALANCE",
    BITESHIP_INSUFFICIENT_BALANCE_MESSAGE,
    40200000,
    "Simulated insufficient balance (mock mode)"
  )
}

export function isSimulatedInsufficientBalanceRequested(input?: {
  simulateError?: BiteshipSimulatedError
  orderNote?: string
}): boolean {
  const envFlag = (process.env.BITESHIP_MOCK_FORCE_INSUFFICIENT_BALANCE ?? "")
    .trim()
    .toLowerCase()
  if (envFlag === "true" || envFlag === "1") return true
  if (input?.simulateError === "insufficient_balance") return true
  if (typeof input?.orderNote === "string" && SIMULATE_NOTE_PATTERN.test(input.orderNote)) {
    return true
  }
  return false
}

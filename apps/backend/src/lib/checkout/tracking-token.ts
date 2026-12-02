import crypto from "crypto"

const DEFAULT_TRACKING_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60
const DEV_FALLBACK_SECRET = "interdispo-dev-tracking-secret-change-in-prod"
let warnedDevFallback = false

interface TrackingTokenPayload {
  d: string
  exp: number
  v: 1
}

export interface TrackingTokenVerifyResult {
  valid: boolean
  displayId?: string
  reason?: string
}

function getTrackingSecret(): string {
  const configured =
    process.env.TRACKING_TOKEN_SECRET?.trim() ||
    process.env.ORDER_TRACKING_MAGIC_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim()

  if (configured) {
    return configured
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("TRACKING_TOKEN_SECRET must be configured in production.")
  }

  if (!warnedDevFallback) {
    warnedDevFallback = true
    console.warn("[tracking-token] TRACKING_TOKEN_SECRET is not set; using development fallback.")
  }
  return DEV_FALLBACK_SECRET
}

function resolveDefaultTtlSeconds(): number {
  const envVal = Number(process.env.ORDER_TRACKING_MAGIC_TTL_SECONDS)
  if (Number.isFinite(envVal) && envVal > 0) {
    return Math.floor(envVal)
  }
  return DEFAULT_TRACKING_TOKEN_TTL_SECONDS
}

function computeHmacSignature(encodedPayload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(encodedPayload).digest("base64url")
}

/**
 * Signs a stateless HMAC-SHA256 tracking token for 1-click order tracking links.
 * Format: <payloadB64Url>.<sigB64Url>
 */
export function signTrackingToken(displayId: string, ttlSeconds?: number): string {
  const normalizedDisplayId = displayId.trim().toUpperCase()
  if (!normalizedDisplayId) {
    throw new Error("displayId is required to sign a tracking token.")
  }

  const ttl = ttlSeconds !== undefined ? Math.floor(ttlSeconds) : resolveDefaultTtlSeconds()
  const nowSeconds = Math.floor(Date.now() / 1000)
  const payload: TrackingTokenPayload = {
    d: normalizedDisplayId,
    exp: nowSeconds + ttl,
    v: 1,
  }

  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")
  const signature = computeHmacSignature(encodedPayload, getTrackingSecret())
  return `${encodedPayload}.${signature}`
}

/**
 * Verifies a stateless HMAC-SHA256 tracking token against an expected displayId.
 */
export function verifyTrackingToken(
  token: string,
  expectedDisplayId: string
): TrackingTokenVerifyResult {
  if (!token || typeof token !== "string") {
    return { valid: false, reason: "missing_token" }
  }

  const parts = token.trim().split(".")
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: "malformed_token" }
  }

  const [encodedPayload, actualSignature] = parts
  const expectedSignature = computeHmacSignature(encodedPayload, getTrackingSecret())

  const actualBuf = Buffer.from(actualSignature, "utf8")
  const expectedBuf = Buffer.from(expectedSignature, "utf8")
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return { valid: false, reason: "invalid_signature" }
  }

  let parsed: unknown
  try {
    const jsonText = Buffer.from(encodedPayload, "base64url").toString("utf8")
    parsed = JSON.parse(jsonText)
  } catch {
    return { valid: false, reason: "invalid_payload" }
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    (parsed as TrackingTokenPayload).v !== 1 ||
    typeof (parsed as TrackingTokenPayload).d !== "string" ||
    typeof (parsed as TrackingTokenPayload).exp !== "number"
  ) {
    return { valid: false, reason: "invalid_payload_shape" }
  }

  const payload = parsed as TrackingTokenPayload
  const nowSeconds = Math.floor(Date.now() / 1000)
  if (payload.exp < nowSeconds) {
    return { valid: false, reason: "token_expired" }
  }

  const tokenDisplayId = payload.d.trim().toUpperCase()
  const targetDisplayId = expectedDisplayId.trim().toUpperCase()
  if (!targetDisplayId || tokenDisplayId !== targetDisplayId) {
    return { valid: false, reason: "display_id_mismatch" }
  }

  return { valid: true, displayId: tokenDisplayId }
}

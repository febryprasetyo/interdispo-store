import { getWhatsAppProvider } from "./index"
import { normalizeIndonesianPhone } from "./phone-normalizer"

export type WahaSessionState =
  | "WORKING"
  | "SCAN_QR_CODE"
  | "STARTING"
  | "STOPPED"
  | "FAILED"
  | "UNREACHABLE"
  | "NOT_CONFIGURED"

export type WahaSessionAction = "start" | "restart" | "stop" | "logout"

export interface WahaConnectedAccount {
  id: string
  pushName: string | null
}

export interface WahaStatusSnapshot {
  activeProvider: string
  wahaConfigured: boolean
  reachable: boolean
  session: string
  baseUrlConfigured: boolean
  status: WahaSessionState
  me: WahaConnectedAccount | null
  qrDataUrl: string | null
  errorMessage: string | null
  checkedAt: string
}

export interface WahaTestSendResult {
  ok: boolean
  provider: string
  toPhone: string
  messageId: string
}

function getWahaConfig() {
  return {
    activeProvider: (process.env.WA_PROVIDER ?? "mock").trim().toLowerCase() || "mock",
    baseUrl: (process.env.WAHA_BASE_URL ?? "").trim().replace(/\/+$/, ""),
    apiKey: (process.env.WAHA_API_KEY ?? "").trim(),
    session: (process.env.WAHA_SESSION ?? "default").trim() || "default",
  }
}

function buildHeaders(apiKey: string, includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {}
  if (apiKey) headers["X-Api-Key"] = apiKey
  if (includeJson) headers["Content-Type"] = "application/json"
  return headers
}

function normalizeState(rawStatus: unknown): WahaSessionState {
  const upper = String(rawStatus ?? "").trim().toUpperCase()
  if (upper === "WORKING") return "WORKING"
  if (upper === "SCAN_QR_CODE") return "SCAN_QR_CODE"
  if (upper === "STARTING") return "STARTING"
  if (upper === "STOPPED") return "STOPPED"
  if (upper === "FAILED") return "FAILED"
  return "STOPPED"
}

async function fetchWahaQrDataUrl(
  baseUrl: string,
  apiKey: string,
  session: string,
  fetchFn: typeof fetch
): Promise<string | null> {
  try {
    const res = await fetchFn(
      `${baseUrl}/api/${encodeURIComponent(session)}/auth/qr?format=image`,
      {
        method: "GET",
        headers: buildHeaders(apiKey),
        signal: AbortSignal.timeout(8000),
      }
    )
    if (!res.ok) return null
    const contentType = res.headers.get("content-type") || "image/png"
    if (contentType.includes("application/json")) {
      const json = (await res.json()) as { data?: string; mimetype?: string }
      if (json.data) {
        return `data:${json.mimetype || "image/png"};base64,${json.data}`
      }
      return null
    }
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length === 0) return null
    return `data:${contentType.split(";")[0]};base64,${buf.toString("base64")}`
  } catch {
    return null
  }
}

/**
 * Fetches live WAHA session status, connected WhatsApp number, and QR code (if awaiting scan).
 */
export async function getWahaSessionStatus(
  fetchFn: typeof fetch = global.fetch
): Promise<WahaStatusSnapshot> {
  const cfg = getWahaConfig()
  const checkedAt = new Date().toISOString()

  if (!cfg.baseUrl) {
    return {
      activeProvider: cfg.activeProvider,
      wahaConfigured: false,
      reachable: false,
      session: cfg.session,
      baseUrlConfigured: false,
      status: "NOT_CONFIGURED",
      me: null,
      qrDataUrl: null,
      errorMessage: "WAHA_BASE_URL belum dikonfigurasi pada environment backend.",
      checkedAt,
    }
  }

  try {
    const res = await fetchFn(
      `${cfg.baseUrl}/api/sessions/${encodeURIComponent(cfg.session)}`,
      {
        method: "GET",
        headers: buildHeaders(cfg.apiKey),
        signal: AbortSignal.timeout(8000),
      }
    )

    if (res.status === 404) {
      return {
        activeProvider: cfg.activeProvider,
        wahaConfigured: true,
        reachable: true,
        session: cfg.session,
        baseUrlConfigured: true,
        status: "STOPPED",
        me: null,
        qrDataUrl: null,
        errorMessage: null,
        checkedAt,
      }
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText)
      return {
        activeProvider: cfg.activeProvider,
        wahaConfigured: true,
        reachable: true,
        session: cfg.session,
        baseUrlConfigured: true,
        status: "FAILED",
        me: null,
        qrDataUrl: null,
        errorMessage: `WAHA HTTP ${res.status}: ${errText.slice(0, 200)}`,
        checkedAt,
      }
    }

    const body = (await res.json()) as {
      status?: string
      me?: { id?: string; pushName?: string } | null
    }
    const state = normalizeState(body.status)
    const me =
      body.me && body.me.id
        ? { id: body.me.id, pushName: body.me.pushName ?? null }
        : null

    const qrDataUrl =
      state === "SCAN_QR_CODE"
        ? await fetchWahaQrDataUrl(cfg.baseUrl, cfg.apiKey, cfg.session, fetchFn)
        : null

    return {
      activeProvider: cfg.activeProvider,
      wahaConfigured: true,
      reachable: true,
      session: cfg.session,
      baseUrlConfigured: true,
      status: state,
      me,
      qrDataUrl,
      errorMessage: null,
      checkedAt,
    }
  } catch (err) {
    return {
      activeProvider: cfg.activeProvider,
      wahaConfigured: true,
      reachable: false,
      session: cfg.session,
      baseUrlConfigured: true,
      status: "UNREACHABLE",
      me: null,
      qrDataUrl: null,
      errorMessage: err instanceof Error ? err.message : String(err),
      checkedAt,
    }
  }
}

/**
 * Executes a session lifecycle action (`start`, `restart`, `stop`, `logout`) on WAHA
 * and returns the refreshed session snapshot.
 */
export async function performWahaSessionAction(
  action: WahaSessionAction,
  fetchFn: typeof fetch = global.fetch
): Promise<WahaStatusSnapshot> {
  const cfg = getWahaConfig()
  if (!cfg.baseUrl) {
    return getWahaSessionStatus(fetchFn)
  }

  const encodedSession = encodeURIComponent(cfg.session)

  if (action === "start") {
    const createRes = await fetchFn(`${cfg.baseUrl}/api/sessions/start`, {
      method: "POST",
      headers: buildHeaders(cfg.apiKey, true),
      body: JSON.stringify({ name: cfg.session, start: true }),
      signal: AbortSignal.timeout(12000),
    })
    if (createRes.status === 422 || createRes.status === 409) {
      await fetchFn(`${cfg.baseUrl}/api/sessions/${encodedSession}/start`, {
        method: "POST",
        headers: buildHeaders(cfg.apiKey),
        signal: AbortSignal.timeout(12000),
      })
    }
  } else {
    await fetchFn(`${cfg.baseUrl}/api/sessions/${encodedSession}/${action}`, {
      method: "POST",
      headers: buildHeaders(cfg.apiKey),
      signal: AbortSignal.timeout(12000),
    })
  }

  return getWahaSessionStatus(fetchFn)
}

/**
 * Sends a test WhatsApp message using the currently configured provider (`WA_PROVIDER`).
 */
export async function sendWahaTestMessage(
  rawPhone: string,
  customMessage?: string
): Promise<WahaTestSendResult> {
  const toPhone = normalizeIndonesianPhone(rawPhone)
  const provider = getWhatsAppProvider()
  const textBody =
    customMessage?.trim() ||
    "Halo, ini adalah pesan uji coba dari Interdispo Store untuk memastikan koneksi WhatsApp Gateway berjalan normal."

  const result = await provider.sendMessage({
    toPhone,
    textBody,
    templateParams: {
      buyerName: "Tim Operasional",
      displayId: "TEST-WA-001",
      paymentStatusLabel: "Uji Koneksi",
      itemSummary: "Verifikasi Layanan WhatsApp",
      grossAmountFormatted: "Rp 0",
      magicLinkUrl: (process.env.STOREFRONT_PUBLIC_URL || "https://interdispo.id").replace(
        /\/+$/,
        ""
      ),
      manualTrackingUrl: `${(
        process.env.STOREFRONT_PUBLIC_URL || "https://interdispo.id"
      ).replace(/\/+$/, "")}/lacak-pesanan`,
    },
  })

  return {
    ok: true,
    provider: provider.provider,
    toPhone,
    messageId: result.messageId,
  }
}

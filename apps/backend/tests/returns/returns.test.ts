import crypto from "crypto"
import fs from "fs/promises"
import path from "path"
import type { MedusaRequest } from "@medusajs/framework/http"
import { resolveAuthenticatedCustomerId, verifyMedusaJwt } from "../../src/lib/account/auth"
import { isWithinReturnWindow, mapReturnClaimRow } from "../../src/lib/returns/returns-service"
import { ReturnsError } from "../../src/lib/returns/types"
import { uploadUnboxingVideo } from "../../src/lib/returns/video-storage"

function signJwt(payload: Record<string, unknown>, secret: string): string {
  const headerB64 = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url")
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest("base64url")
  return `${headerB64}.${payloadB64}.${sig}`
}

describe("Customer JWT Auth & Returns Validation", () => {
  const secret = process.env.JWT_SECRET || "supersecret-jwt-key-dev-only"

  test("verifyMedusaJwt validates HS256 token and rejects expired or tampered tokens", () => {
    const valid = signJwt(
      { actor_id: "cus_123", actor_type: "customer", exp: Math.floor(Date.now() / 1000) + 3600 },
      secret
    )
    expect(verifyMedusaJwt(valid, secret)?.actor_id).toBe("cus_123")

    const expired = signJwt(
      { actor_id: "cus_123", actor_type: "customer", exp: Math.floor(Date.now() / 1000) - 60 },
      secret
    )
    expect(verifyMedusaJwt(expired, secret)).toBeNull()

    const tampered = `${valid.slice(0, -4)}xxxx`
    expect(verifyMedusaJwt(tampered, secret)).toBeNull()
  })

  test("resolveAuthenticatedCustomerId supports auth_context and Bearer JWT", () => {
    const reqCtx = {
      auth_context: { actor_id: "cus_ctx_1", actor_type: "customer" },
      headers: {},
    } as unknown as MedusaRequest
    expect(resolveAuthenticatedCustomerId(reqCtx)).toBe("cus_ctx_1")

    const token = signJwt(
      { actor_id: "cus_jwt_2", actor_type: "customer", exp: Math.floor(Date.now() / 1000) + 3600 },
      secret
    )
    const reqBearer = {
      headers: { authorization: `Bearer ${token}` },
    } as unknown as MedusaRequest
    expect(resolveAuthenticatedCustomerId(reqBearer)).toBe("cus_jwt_2")

    const adminToken = signJwt(
      { actor_id: "usr_admin", actor_type: "user", exp: Math.floor(Date.now() / 1000) + 3600 },
      secret
    )
    const reqAdmin = {
      headers: { authorization: `Bearer ${adminToken}` },
    } as unknown as MedusaRequest
    expect(resolveAuthenticatedCustomerId(reqAdmin)).toBeNull()
  })

  test("isWithinReturnWindow enforces returnClaimWindowHours from delivery timestamp", () => {
    const now = Date.UTC(2026, 11, 1, 12, 0, 0)
    const within48h = new Date(now - 48 * 3600 * 1000).toISOString()
    const expired80h = new Date(now - 80 * 3600 * 1000).toISOString()

    expect(isWithinReturnWindow(within48h, 72, now)).toBe(true)
    expect(isWithinReturnWindow(expired80h, 72, now)).toBe(false)
    expect(isWithinReturnWindow(null, 72, now)).toBe(false)
  })

  test("uploadUnboxingVideo rejects invalid MIME, empty buffer, and >50MB, and stores valid MP4", async () => {
    await expect(
      uploadUnboxingVideo({
        buffer: Buffer.from("hello"),
        mimeType: "image/png",
        sizeBytes: 5,
        displayId: "IDP-20261201-AAAA",
      })
    ).rejects.toMatchObject({ code: "INVALID_VIDEO_MIME", status: 400 })

    await expect(
      uploadUnboxingVideo({
        buffer: Buffer.alloc(0),
        mimeType: "video/mp4",
        sizeBytes: 0,
        displayId: "IDP-20261201-AAAA",
      })
    ).rejects.toMatchObject({ code: "EMPTY_VIDEO_FILE", status: 400 })

    await expect(
      uploadUnboxingVideo({
        buffer: Buffer.from("x"),
        mimeType: "video/mp4",
        sizeBytes: 51 * 1024 * 1024,
        displayId: "IDP-20261201-AAAA",
      })
    ).rejects.toBeInstanceOf(ReturnsError)

    const result = await uploadUnboxingVideo({
      buffer: Buffer.from("fake-mp4-binary-payload"),
      mimeType: "video/mp4",
      sizeBytes: 23,
      displayId: "IDP-TEST-001",
    })
    expect(result.storage).toBe("local")
    expect(result.mimeType).toBe("video/mp4")
    expect(result.url).toContain("/static/returns/IDP-TEST-001-")

    const filename = result.url.split("/static/returns/")[1]
    if (filename) {
      await fs.rm(path.resolve(process.cwd(), "static", "returns", filename), { force: true })
    }
  })

  test("mapReturnClaimRow normalizes DB row to ReturnClaimRecord", () => {
    const mapped = mapReturnClaimRow({
      id: "ret_1",
      order_id: "ord_1",
      display_id: "IDP-20261201-ABCD",
      customer_id: "cus_1",
      customer_name: "Klinik Sehat",
      customer_contact: "klinik@example.com",
      reason: "Kemasan Rusak",
      description: "Segel terbuka saat diterima",
      unboxing_video_url: "https://cdn.example.com/v.mp4",
      photo_urls: ["https://cdn.example.com/p1.jpg"],
      items: [{ sku: "SKU-1", title: "Kasa Steril", quantity: 2, unit_price: 25000 }],
      refund_amount: "50000",
      status: "pending_review",
      reviewer_email: null,
      review_note: null,
      reviewed_at: null,
      created_at: "2026-12-01T08:00:00.000Z",
      updated_at: "2026-12-01T08:00:00.000Z",
    })

    expect(mapped.refund_amount).toBe(50000)
    expect(mapped.status).toBe("pending_review")
    expect(mapped.items).toHaveLength(1)
  })
})
